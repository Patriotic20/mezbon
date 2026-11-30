import { after, createTestApp, HOUR, MINUTE, type Agent, type TestApp } from './helpers.js';

const DAY = 24 * HOUR;
const NOON_ISO = '2027-06-10T12:00:00+05:00';

let t: TestApp;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(async () => {
  await t.close();
});
beforeEach(async () => {
  await t.reset();
});

const ops = () => t.provider.operations.map((o) => o.type);

/** An open request: a 3-hour walk for 2 adults and a child, $84.00 in summer. */
function openRequest(startAt: Date, overrides: Record<string, unknown> = {}) {
  return {
    city: 'samarkand',
    language: 'en',
    wishes: 'Old town courtyards and a good plov place, call me on +998 90 123 45 67',
    startAt: startAt.toISOString(),
    durationHours: 3,
    adults: 2,
    children: 1,
    infants: 0,
    meetingPoint: 'In front of the Registan ticket office',
    ...overrides,
  };
}

async function notified(userId: string) {
  const rows = await t.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  return rows.map((n) => n.type);
}

async function feed(agent: Agent) {
  return (await agent.get('/open-requests').expect(200)).body as { id: string; myApplication: unknown }[];
}

/** A guest, two hosts in Samarkand, one in Bukhara, and an open request for a tour two days from now. */
async function posted(startAt: Date = after(2 * DAY), overrides: Record<string, unknown> = {}) {
  const aziz = await t.host('Aziz');
  const dilnoza = await t.host('Dilnoza');
  const farhod = await t.host('Farhod', { city: 'bukhara' });
  const guest = await t.user('GUEST', 'Emma');
  const res = await guest.agent.post('/open-requests').send(openRequest(startAt, overrides)).expect(201);
  return { aziz, dilnoza, farhod, guest, id: res.body.id as string, startAt, created: res.body };
}

describe('open requests', () => {
  it('runs the whole flow: post, apply, approve, contacts, tour, payout, review', async () => {
    const { aziz, dilnoza, farhod, guest, id, created } = await posted();

    // No host yet, nothing charged, contacts in the wishes masked.
    expect(created.status).toBe('PENDING');
    expect(created.open).toBe(true);
    expect(created.host).toBeNull();
    expect(created.price.totalCents).toBe(8400);
    expect(created.actions).toEqual(['approve', 'cancel']);
    expect(created.wishes).not.toContain('123 45 67');
    expect(ops()).toEqual([]);

    // Every host of the city hears about it; hosts elsewhere do not.
    expect(await notified(aziz.id)).toEqual(['REQUEST_NEW']);
    expect(await notified(dilnoza.id)).toEqual(['REQUEST_NEW']);
    expect(await notified(farhod.id)).toEqual([]);
    expect(await feed(farhod.agent)).toEqual([]);

    const [inFeed] = await feed(aziz.agent);
    expect(inFeed).toMatchObject({ id, city: 'samarkand', language: 'en', speaksLanguage: true, myApplication: null });
    expect(inFeed).toMatchObject({ hostShareCents: 5880, guest: { firstName: 'Emma' } });

    await aziz.agent.post(`/open-requests/${id}/applications`).send({ message: 'Text me at @aziz_sam' }).expect(200);
    await dilnoza.agent.post(`/open-requests/${id}/applications`).send({}).expect(200);
    expect(await notified(guest.id)).toEqual(['APPLICATION_NEW', 'APPLICATION_NEW']);
    expect((await feed(aziz.agent))[0]).toMatchObject({ myApplication: { status: 'PENDING' } });

    // The guest asked for a host who speaks German: Dilnoza does, so she comes first despite a lower rating.
    await t.prisma.userLanguage.create({ data: { userId: dilnoza.id, code: 'de', level: 'FLUENT' } });
    await t.prisma.hostProfile.update({ where: { userId: aziz.id }, data: { ratingAvg: 5, ratingCount: 30 } });
    await t.prisma.booking.update({ where: { id }, data: { language: 'de' } });
    const applicants = (await guest.agent.get(`/bookings/${id}/applications`).expect(200)).body;
    expect(applicants.map((a: { host: { firstName: string } }) => a.host.firstName)).toEqual(['Dilnoza', 'Aziz']);
    expect(applicants.map((a: { matchesNeeds: boolean }) => a.matchesNeeds)).toEqual([true, false]);
    expect(applicants[1].message).not.toContain('aziz_sam');
    // Applicants see only their own offer, through the feed.
    await aziz.agent.get(`/bookings/${id}/applications`).expect(404);

    const chosen = applicants[0].id as string;
    const approved = await guest.agent
      .post(`/bookings/${id}/applications/${chosen}/approve`)
      .send({ paymentToken: 'tok_test_visa' })
      .expect(200);
    expect(approved.body.status).toBe('CONFIRMED');
    expect(approved.body.host.firstName).toBe('Dilnoza');
    expect(approved.body.host.contacts.telegram).toBe('host_handle');
    expect(ops()).toEqual(['hold', 'capture']);

    expect(await notified(dilnoza.id)).toEqual(['REQUEST_NEW', 'APPLICATION_APPROVED']);
    expect(await notified(aziz.id)).toEqual(['REQUEST_NEW', 'APPLICATION_DECLINED']);
    expect(await feed(aziz.agent)).toEqual([]);
    const hostView = (await dilnoza.agent.get(`/bookings/${id}`).expect(200)).body;
    expect(hostView.guest.contacts.phone).toMatch(/^\+99890/);
    expect(hostView.price.hostShareCents).toBe(5880);

    // From here on it is an ordinary booking: chat, the tour, payout, review.
    await guest.agent.post(`/bookings/${id}/messages`).send({ text: 'See you at ten!' }).expect(201);
    t.clock.set(after(2 * DAY + 4 * HOUR));
    await guest.agent.post(`/bookings/${id}/complete`).expect(200);
    expect(ops()).toEqual(['hold', 'capture', 'payout']);
    await guest.agent.post(`/bookings/${id}/review`).send({ rating: 5, text: 'Wonderful' }).expect(201);
    const done = (await guest.agent.get(`/bookings/${id}`).expect(200)).body;
    expect(done.status).toBe('PAID_OUT');
    expect(done.review.rating).toBe(5);
  });

  it('expires a request nobody applied to, without touching the card', async () => {
    const { guest, id } = await posted();
    t.clock.advance(3 * HOUR - MINUTE);
    await t.bookings.sweep();
    expect((await guest.agent.get(`/bookings/${id}`).expect(200)).body.status).toBe('PENDING');

    t.clock.advance(2 * MINUTE);
    await t.bookings.sweep();
    expect((await guest.agent.get(`/bookings/${id}`).expect(200)).body.status).toBe('EXPIRED');
    expect(await notified(guest.id)).toEqual(['BOOKING_EXPIRED']);
    expect(ops()).toEqual([]);
  });

  it('keeps a request with applicants open until an hour before the tour', async () => {
    const { aziz, guest, id, startAt } = await posted();
    await aziz.agent.post(`/open-requests/${id}/applications`).send({}).expect(200);

    // Past the application deadline, the guest can still choose among those who applied.
    t.clock.advance(5 * HOUR);
    await t.bookings.sweep();
    expect((await guest.agent.get(`/bookings/${id}`).expect(200)).body.status).toBe('PENDING');
    const late = await t.host('Late');
    expect((await late.agent.post(`/open-requests/${id}/applications`).send({}).expect(409)).body.code).toBe('APPLICATIONS_CLOSED');

    t.clock.set(after(-HOUR + MINUTE, startAt));
    await t.bookings.sweep();
    const expired = (await guest.agent.get(`/bookings/${id}`).expect(200)).body;
    expect(expired.status).toBe('EXPIRED');
    expect(expired.actions).toEqual([]);
    expect(await notified(aziz.id)).toEqual(['REQUEST_NEW', 'APPLICATION_DECLINED']);
  });

  it('lets a host withdraw and apply again, once, and only in their city', async () => {
    const { aziz, farhod, id } = await posted();
    await aziz.agent.post(`/open-requests/${id}/applications`).send({}).expect(200);
    expect((await aziz.agent.post(`/open-requests/${id}/applications`).send({}).expect(409)).body.code).toBe('ALREADY_APPLIED');
    await aziz.agent.delete(`/open-requests/${id}/applications/mine`).expect(200);
    expect((await feed(aziz.agent))[0]).toMatchObject({ myApplication: null });
    await aziz.agent.post(`/open-requests/${id}/applications`).send({ message: 'Back in' }).expect(200);
    expect((await feed(aziz.agent))[0]).toMatchObject({ myApplication: { status: 'PENDING', message: 'Back in' } });

    expect((await farhod.agent.post(`/open-requests/${id}/applications`).send({}).expect(403)).body.code).toBe('OTHER_CITY');
    const guestAgent = (await t.user('GUEST', 'Nosir')).agent;
    await guestAgent.get('/open-requests').expect(403);
  });

  it('tells the applicants when the guest cancels', async () => {
    const { aziz, guest, id } = await posted();
    await aziz.agent.post(`/open-requests/${id}/applications`).send({}).expect(200);
    const cancelled = await guest.agent.post(`/bookings/${id}/cancel`).send({}).expect(200);
    expect(cancelled.body.status).toBe('CANCELLED_BY_GUEST');
    expect(await notified(aziz.id)).toEqual(['REQUEST_NEW', 'APPLICATION_DECLINED']);
    expect(ops()).toEqual([]);
  });

  it('sends a request starting within three hours only to hosts who are active now', async () => {
    const guest = await t.user('GUEST', 'Emma');
    const sleepy = await t.host('Sleepy');
    const soon = openRequest(after(2 * HOUR));
    expect((await guest.agent.post('/open-requests').send(soon).expect(409)).body.code).toBe('NO_ACTIVE_HOSTS_IN_CITY');

    const awake = await t.host('Awake');
    await awake.agent.patch('/me/host-profile/active-now').send({ active: true }).expect(200);
    const { body } = await guest.agent.post('/open-requests').send(soon).expect(201);
    expect(await notified(awake.id)).toEqual(['REQUEST_NEW']);
    expect(await feed(sleepy.agent)).toEqual([]);
    expect((await sleepy.agent.post(`/open-requests/${body.id}/applications`).send({}).expect(409)).body.code).toBe(
      'HOST_NOT_ACTIVE',
    );
    // A 2-hour lead leaves 15 minutes to apply.
    expect(new Date(body.respondBy).getTime() - Date.parse(NOON_ISO)).toBe(15 * MINUTE);
  });

  it('checks the city, the lead time and the three-per-date limit', async () => {
    const guest = await t.user('GUEST', 'Emma');
    await t.host('Aziz');
    const day = after(2 * DAY);
    expect(
      (await guest.agent.post('/open-requests').send(openRequest(day, { city: 'khiva' })).expect(409)).body.code,
    ).toBe('NO_HOSTS_IN_CITY');
    expect((await guest.agent.post('/open-requests').send(openRequest(after(30 * MINUTE))).expect(409)).body.code).toBe(
      'TOO_LATE_TO_BOOK',
    );
    expect(
      (await guest.agent.post('/open-requests').send(openRequest(day, { adults: 6, children: 1 })).expect(400)).body.code,
    ).toBe('VALIDATION_FAILED');

    for (const h of [0, 4, 8]) await guest.agent.post('/open-requests').send(openRequest(after(h * HOUR, day))).expect(201);
    expect((await guest.agent.post('/open-requests').send(openRequest(after(9 * HOUR, day))).expect(409)).body.code).toBe(
      'TOO_MANY_REQUESTS',
    );
  });

  it('closes the host’s other offers for the same time once they are chosen', async () => {
    const { aziz, guest, id, startAt } = await posted();
    const other = await t.user('GUEST', 'Kenji');
    const clash = await other.agent.post('/open-requests').send(openRequest(after(HOUR, startAt))).expect(201);
    await aziz.agent.post(`/open-requests/${id}/applications`).send({}).expect(200);
    await aziz.agent.post(`/open-requests/${clash.body.id}/applications`).send({}).expect(200);

    const [application] = (await guest.agent.get(`/bookings/${id}/applications`).expect(200)).body;
    await guest.agent
      .post(`/bookings/${id}/applications/${application.id}/approve`)
      .send({ paymentToken: 'tok_test_visa' })
      .expect(200);

    expect((await other.agent.get(`/bookings/${clash.body.id}/applications`).expect(200)).body).toEqual([]);
    // Approving twice, or approving on a request that is no longer open, is refused.
    await guest.agent
      .post(`/bookings/${id}/applications/${application.id}/approve`)
      .send({ paymentToken: 'tok_test_visa' })
      .expect(409);
  });

  it('puts the request back when the card is declined on approval', async () => {
    const { aziz, guest, id } = await posted();
    await aziz.agent.post(`/open-requests/${id}/applications`).send({}).expect(200);
    const [application] = (await guest.agent.get(`/bookings/${id}/applications`).expect(200)).body;
    const declined = await guest.agent
      .post(`/bookings/${id}/applications/${application.id}/approve`)
      .send({ paymentToken: 'decline_me' })
      .expect(402);
    expect(declined.body.code).toBe('PAYMENT_DECLINED');
    const view = (await guest.agent.get(`/bookings/${id}`).expect(200)).body;
    expect(view.status).toBe('PENDING');
    expect(view.host).toBeNull();

    await guest.agent
      .post(`/bookings/${id}/applications/${application.id}/approve`)
      .send({ paymentToken: 'tok_test_visa' })
      .expect(200);
  });
});
