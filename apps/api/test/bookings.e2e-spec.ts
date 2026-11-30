import { after, createTestApp, HOUR, MINUTE, TINY_PNG, tour, type Agent, type TestApp } from './helpers.js';

const DAY = 24 * HOUR;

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

/** A guest, an approved host, and a request for a tour two days from now. */
async function requested(startAt: Date = after(2 * DAY)) {
  const host = await t.host('Aziz');
  const guest = await t.user('GUEST', 'Emma');
  const res = await guest.agent.post('/bookings').send(tour(host.id, startAt)).expect(201);
  return { host, guest, id: res.body.id as string, startAt };
}

async function confirmed(startAt: Date = after(2 * DAY)) {
  const ctx = await requested(startAt);
  await ctx.host.agent.post(`/bookings/${ctx.id}/accept`).expect(200);
  return ctx;
}

const view = async (agent: Agent, id: string) => (await agent.get(`/bookings/${id}`).expect(200)).body;

describe('becoming a host', () => {
  it('takes a new host from registration through moderation into search', async () => {
    const aziz = t.agent();
    await aziz
      .post('/auth/register')
      .send({ email: 'Aziz@Test.Local', password: 'long-enough-pw', role: 'HOST', firstName: 'Aziz', gender: 'MALE', nativeLanguage: 'uz' })
      .expect(201);
    await aziz
      .put('/me/host-profile')
      .send({ bio: 'Third-generation ceramics maker, happy to show you the workshops.', city: 'bukhara' })
      .expect(200);

    const incomplete = await aziz.post('/me/host-profile/submit').expect(400);
    expect(incomplete.body.code).toBe('HOST_PROFILE_INCOMPLETE');
    expect(incomplete.body.details.missing).toEqual(['lastName', 'phone', 'photo', 'birthYear', 'payoutCard']);

    await aziz
      .patch('/me')
      .send({ lastName: 'Karimov', birthYear: 1999, languages: [{ code: 'uz', level: 'NATIVE' }, { code: 'en', level: 'FLUENT' }] })
      .expect(200);
    await aziz.post('/me/photo').attach('photo', TINY_PNG, 'me.png').expect(201);
    await aziz.post('/me/photo').attach('photo', Buffer.from('<script>alert(1)</script>'), 'me.png').expect(400);

    expect((await aziz.patch('/me').send({ phone: '998901234567' }).expect(400)).body.code).toBeDefined();
    const saved = await aziz.patch('/me').send({ phone: '+998901234567' }).expect(200);
    expect(saved.body.phone).toBe('+998901234567');

    const withCard = await aziz.post('/me/host-profile/card').send({ cardNumber: '8600 1234 5678 9012' }).expect(200);
    expect(withCard.body.hostProfile.payoutCardLast4).toBe('9012');
    expect(JSON.stringify(withCard.body)).not.toContain('payoutCardToken');

    const submitted = await aziz.post('/me/host-profile/submit').expect(200);
    expect(submitted.body.hostProfile.verificationStatus).toBe('PENDING');
    expect((await t.agent().get('/hosts?city=bukhara').expect(200)).body.total).toBe(0);

    const admin = await t.user('ADMIN');
    const queue = await admin.agent.get('/admin/hosts').expect(200);
    expect(queue.body).toHaveLength(1);
    await aziz.get('/admin/hosts').expect(403);
    await admin.agent.post(`/admin/hosts/${queue.body[0].id}/decision`).send({ approve: true }).expect(200);

    const found = await t.agent().get('/hosts?city=bukhara&durationHours=2&adults=1').expect(200);
    expect(found.body.total).toBe(1);
    expect(found.body.price.totalCents).toBe(3000);

    // The public profile carries the host's name, but no way to reach them directly.
    const profile = await t.agent().get(`/hosts/${queue.body[0].id}`).expect(200);
    expect(profile.body.firstName).toBe('Aziz');
    expect(profile.body.age).toBeGreaterThan(20);
    expect(profile.body.lastName).toBe('Karimov');
    expect(JSON.stringify(profile.body)).not.toMatch(/998901234567|aziz@test/i);
  });

  it('rejects a duplicate e-mail and a wrong password', async () => {
    const body = { email: 'a@test.local', password: 'long-enough-pw', role: 'GUEST', firstName: 'A', gender: 'FEMALE', nativeLanguage: 'en', otherLanguage: 'ru' };
    const first = t.agent();
    await first.post('/auth/register').send(body).expect(201);
    expect((await first.get('/me').expect(200)).body.languages).toEqual([
      { code: 'en', level: 'NATIVE' },
      { code: 'ru', level: 'CONVERSATIONAL' },
    ]);
    await t.agent().post('/auth/register').send({ ...body, email: 'b@test.local', otherLanguage: 'en' }).expect(400);
    const { nativeLanguage: _omitted, ...withoutNative } = body;
    await t.agent().post('/auth/register').send({ ...withoutNative, email: 'c@test.local' }).expect(400);
    expect((await t.agent().post('/auth/register').send(body).expect(409)).body.code).toBe('EMAIL_TAKEN');
    await t.agent().post('/auth/login').send({ email: body.email, password: 'not-the-password' }).expect(401);
    await t.agent().get('/me').expect(401);
    expect((await t.agent().get('/auth/session').expect(200)).body).toEqual({ user: null });
  });

  it('renews an expired session from the refresh cookie', async () => {
    const signUp = await t
      .agent()
      .post('/auth/register')
      .send({ email: 'emma@test.local', password: 'long-enough-pw', role: 'GUEST', firstName: 'Emma', gender: 'FEMALE', nativeLanguage: 'en' })
      .expect(201);
    const cookies = signUp.headers['set-cookie'] as unknown as string[];
    const refresh = cookies.find((c) => c.startsWith('mz_refresh='))?.split(';')[0] ?? '';
    expect(refresh).not.toBe('');

    // Only the long-lived cookie is left, as when the short-lived one has expired in the browser.
    const renewed = await t.agent().get('/auth/session').set('Cookie', refresh).expect(200);
    expect(renewed.body.user.firstName).toBe('Emma');
    expect(String(renewed.headers['set-cookie'])).toContain('mz_access=');

    // The token for the WebSocket is not a way into the REST API.
    const access = cookies.find((c) => c.startsWith('mz_access='))?.split(';')[0] ?? '';
    const { token } = (await t.agent().get('/auth/socket-token').set('Cookie', access).expect(200)).body;
    await t.agent().get('/me').set('Authorization', `Bearer ${token}`).expect(401);
    await t.agent().get('/auth/socket-token').expect(401);

    // A refresh token is not accepted where an access token is expected.
    await t.agent().get('/me').set('Cookie', refresh.replace('mz_refresh=', 'mz_access=')).expect(401);
    await t.agent().get('/auth/session').set('Cookie', 'mz_refresh=not-a-token').expect(200, { user: null });
  });
});

describe('request and confirmation', () => {
  it('runs the whole flow: request, chat, confirm, tour, payout, review', async () => {
    const { host, guest, id } = await requested();

    // Request sent: money on hold, 3 hours to answer, contacts closed.
    let asGuest = await view(guest.agent, id);
    expect(asGuest.status).toBe('PENDING');
    expect(asGuest.price).toEqual({ totalCents: 8400, totalUzs: 1_008_000, uzsPerUsd: 12_000 });
    expect(new Date(asGuest.respondBy)).toEqual(after(3 * HOUR));
    expect(asGuest.host.contacts).toBeNull();
    expect(asGuest.actions).toEqual(['cancel', 'chat']);
    expect(ops()).toEqual(['hold']);
    expect(t.provider.operations[0]?.amountUzs).toBe(1_008_000);

    const inbox = await host.agent.get('/notifications').expect(200);
    expect(inbox.body.unread).toBe(1);
    expect(inbox.body.items[0]).toMatchObject({ type: 'BOOKING_REQUEST', payload: { bookingId: id } });

    // Before confirmation the chat hides anything that lets the two meet outside the platform.
    const sent = await guest.agent.post(`/bookings/${id}/messages`).send({ text: 'Hi! Call me on +998 90 123 45 67' }).expect(201);
    expect(sent.body.text).toBe('Hi! Call me on •••');

    const asHost = await host.agent.post(`/bookings/${id}/accept`).expect(200);
    expect(asHost.body.status).toBe('CONFIRMED');
    expect(asHost.body.price.hostShareCents).toBe(5880);
    expect(asHost.body.guest.contacts.phone).toMatch(/^\+99890/);
    expect(ops()).toEqual(['hold', 'capture']);

    asGuest = await view(guest.agent, id);
    expect(asGuest.host.contacts).toMatchObject({ telegram: 'host_handle' });
    const open = await host.agent.post(`/bookings/${id}/messages`).send({ text: 'My number: +998 90 765 43 21' }).expect(201);
    expect(open.body.text).toContain('+998 90 765 43 21');
    expect((await guest.agent.get(`/bookings/${id}/messages`).expect(200)).body).toHaveLength(2);

    // The guest can only confirm the tour once it has started.
    await guest.agent.post(`/bookings/${id}/complete`).expect(409);
    t.clock.set(after(2 * DAY + 3 * HOUR));
    const done = await guest.agent.post(`/bookings/${id}/complete`).expect(200);
    expect(done.body.status).toBe('PAID_OUT');
    expect(ops()).toEqual(['hold', 'capture', 'payout']);
    expect(t.provider.operations[2]?.amountUzs).toBe(705_600); // $58.80

    const paid = await view(host.agent, id);
    expect(paid.hostEarnedCents).toBe(5880);
    expect(paid.payout).toMatchObject({ status: 'SENT', amountCents: 5880 });

    await guest.agent.post(`/bookings/${id}/review`).send({ rating: 5, text: 'Wonderful afternoon' }).expect(201);
    await guest.agent.post(`/bookings/${id}/review`).send({ rating: 1 }).expect(409);
    await host.agent.post(`/bookings/${id}/review`).send({ rating: 5 }).expect(409);
    const profile = await t.agent().get(`/hosts/${host.id}`).expect(200);
    expect(profile.body).toMatchObject({ ratingAvg: 5, ratingCount: 1, avgResponseMinutes: 0 });
    expect((await t.agent().get(`/hosts/${host.id}/reviews`).expect(200)).body[0].author.firstName).toBe('Emma');
  });

  it('releases the hold when the host declines, and suggests similar hosts', async () => {
    const { host, guest, id } = await requested();
    const other = await t.host('Dilnoza');

    const declined = await host.agent.post(`/bookings/${id}/decline`).expect(200);
    expect(declined.body.status).toBe('DECLINED');
    expect(ops()).toEqual(['hold', 'release']);
    expect((await view(guest.agent, id)).refundCents).toBe(8400);

    const similar = await guest.agent.get(`/bookings/${id}/similar-hosts`).expect(200);
    expect(similar.body.map((h: { id: string }) => h.id)).toEqual([other.id]);
    await host.agent.post(`/bookings/${id}/accept`).expect(409);
  });

  it('expires a request the host did not answer in time', async () => {
    const { host, guest, id } = await requested();

    t.clock.advance(3 * HOUR - MINUTE);
    await t.bookings.sweep();
    expect((await view(guest.agent, id)).status).toBe('PENDING');

    t.clock.advance(MINUTE);
    expect((await view(host.agent, id)).actions).toEqual(['chat']);
    await host.agent.post(`/bookings/${id}/accept`).expect(409);
    await t.bookings.sweep();
    expect((await view(guest.agent, id)).status).toBe('EXPIRED');
    expect(ops()).toEqual(['hold', 'release']);
  });

  it('does not create a request when the card is declined', async () => {
    const host = await t.host('Aziz');
    const guest = await t.user('GUEST');
    const res = await guest.agent.post('/bookings').send(tour(host.id, after(2 * DAY), { paymentToken: 'decline_me' })).expect(402);
    expect(res.body.code).toBe('PAYMENT_DECLINED');
    expect(await t.prisma.booking.count()).toBe(0);
  });

  it('validates the group and the tour length', async () => {
    const host = await t.host('Aziz');
    const guest = await t.user('GUEST');
    const send = (overrides: Record<string, unknown>) => guest.agent.post('/bookings').send(tour(host.id, after(2 * DAY), overrides));
    await send({ adults: 4, children: 3 }).expect(400);
    await send({ durationHours: 7 }).expect(400);
    await send({ adults: 0 }).expect(400);
    await send({ adults: 4, children: 2, infants: 5 }).expect(400); // 11 people
    await send({ adults: 4, children: 2, infants: 4 }).expect(201); // 10 people
    await host.agent.post('/bookings').send(tour(host.id, after(2 * DAY))).expect(400);
  });
});

describe('booking rules', () => {
  it('prices a guest whose native language is Uzbek at the local tariff', async () => {
    const host = await t.host('Aziz');
    const local = await t.user('GUEST', 'Dilshod', 'uz');
    const visitor = await t.user('GUEST', 'Emma');
    const in2h1 = { hostId: host.id, startAt: '2027-10-05T10:00:00+05:00', durationHours: 2, adults: 1 };

    // The same table for both; the so'm differ: 150 000 for a local, 360 000 at the exchange rate.
    const asLocal = await local.agent.post('/pricing/quote').send(in2h1).expect(200);
    expect(asLocal.body.price).toMatchObject({ totalCents: 3000, uzsPerUsd: 5000, totalUzs: 150_000 });
    const asVisitor = await visitor.agent.post('/pricing/quote').send(in2h1).expect(200);
    expect(asVisitor.body.price).toMatchObject({ totalCents: 3000, uzsPerUsd: 12_000, totalUzs: 360_000 });
    // Nobody signed in: the visitor's price.
    expect((await t.agent().post('/pricing/quote').send(in2h1).expect(200)).body.price.totalUzs).toBe(360_000);

    // What is held on the card is the local amount, and the booking keeps its rate.
    const booked = await local.agent.post('/bookings').send(tour(host.id, after(2 * DAY), { durationHours: 3, adults: 2, children: 1 })).expect(201);
    expect(booked.body.price).toEqual({ totalCents: 8400, totalUzs: 420_000, uzsPerUsd: 5000 });
    expect(t.provider.operations.at(-1)).toMatchObject({ amountUzs: 420_000 });
  });

  it('prices a tour by its length and group, the same with every host and in every month', async () => {
    const [aziz, dilnoza] = await Promise.all([t.host('Aziz'), t.host('Dilnoza')]);
    // Base 2 h = $30; two adults = 150%. October used to cost 15% more; no month does now.
    const tourIn = { startAt: '2027-10-05T10:00:00+05:00', durationHours: 2, adults: 2 };
    const quote = (hostId: string) => t.agent().post('/pricing/quote').send({ hostId, ...tourIn }).expect(200);

    const first = await quote(aziz.id);
    expect(first.body.price).toMatchObject({ baseCents: 3000, totalCents: 4500, platformFeeCents: 1350, hostShareCents: 3150 });
    expect(first.body).toMatchObject({ bookable: true, reason: null });
    expect((await quote(dilnoza.id)).body.price).toEqual(first.body.price);

    // The catalogue states that one price once, not per host.
    const found = await t.agent().get(`/hosts?durationHours=2&adults=2&startAt=${encodeURIComponent(tourIn.startAt)}`).expect(200);
    expect(found.body.price).toEqual(first.body.price);
    expect(found.body.items).toHaveLength(2);
    expect(found.body.items[0]).not.toHaveProperty('price');
  });

  it('sends a tour starting within three hours only to hosts who are active now', async () => {
    const host = await t.host('Aziz');
    const idle = await t.host('Dilnoza');
    const guest = await t.user('GUEST');
    const soon = after(2 * HOUR);

    expect((await guest.agent.post('/bookings').send(tour(host.id, soon)).expect(409)).body.code).toBe('HOST_NOT_ACTIVE');
    await host.agent.patch('/me/host-profile/active-now').send({ active: true }).expect(200);

    const found = await t.agent().get(`/hosts?city=samarkand&startAt=${encodeURIComponent(soon.toISOString())}`).expect(200);
    expect(found.body.items.map((h: { id: string }) => h.id)).toEqual([host.id]);
    expect(found.body.items[0].activeNow).toBe(true);
    expect((await t.agent().get('/hosts?city=samarkand').expect(200)).body.total).toBe(2);

    const res = await guest.agent.post('/bookings').send(tour(host.id, soon)).expect(201);
    expect(new Date(res.body.respondBy)).toEqual(after(15 * MINUTE));

    const late = await guest.agent.post('/bookings').send(tour(idle.id, after(59 * MINUTE))).expect(409);
    expect(late.body.code).toBe('TOO_LATE_TO_BOOK');

    // "Active now" switches itself off.
    t.clock.advance(3 * HOUR + MINUTE);
    expect((await t.agent().get(`/hosts/${host.id}`).expect(200)).body.activeNow).toBe(false);
  });

  it('allows three open requests per date and cancels the rest once a host confirms', async () => {
    const hosts = await Promise.all(['A', 'B', 'C', 'D'].map((name) => t.host(name)));
    const guest = await t.user('GUEST');
    const day = after(2 * DAY);
    const ids: string[] = [];
    for (const host of hosts.slice(0, 3)) {
      ids.push((await guest.agent.post('/bookings').send(tour(host.id, day)).expect(201)).body.id);
    }

    expect((await guest.agent.post('/bookings').send(tour(hosts[0]!.id, day)).expect(409)).body.code).toBe('ALREADY_REQUESTED');
    expect((await guest.agent.post('/bookings').send(tour(hosts[3]!.id, day)).expect(409)).body.code).toBe('TOO_MANY_REQUESTS');
    // Another date is a separate allowance.
    await guest.agent.post('/bookings').send(tour(hosts[3]!.id, after(3 * DAY))).expect(201);

    await hosts[1]!.agent.post(`/bookings/${ids[1]}/accept`).expect(200);
    const mine = (await guest.agent.get('/bookings').expect(200)).body as { id: string; status: string; cancelReason: string | null }[];
    const status = (id: string | undefined) => mine.find((b) => b.id === id);
    expect(status(ids[1])?.status).toBe('CONFIRMED');
    expect(status(ids[0])).toMatchObject({ status: 'CANCELLED_BY_GUEST', cancelReason: 'OTHER_HOST_CONFIRMED' });
    expect(status(ids[2])).toMatchObject({ status: 'CANCELLED_BY_GUEST', cancelReason: 'OTHER_HOST_CONFIRMED' });
    expect(mine.filter((b) => b.status === 'PENDING')).toHaveLength(1);
    expect(ops().filter((o) => o === 'release')).toHaveLength(2);
    expect((await hosts[0]!.agent.get('/bookings?side=host').expect(200)).body[0].status).toBe('CANCELLED_BY_GUEST');
  });

  it('keeps a host with a confirmed tour out of overlapping requests', async () => {
    const { host, startAt } = await confirmed();
    const second = await t.user('GUEST', 'Liam');
    const overlapping = after(2 * HOUR, startAt);

    const quote = await second.agent
      .post('/pricing/quote')
      .send({ hostId: host.id, startAt: overlapping.toISOString(), durationHours: 2, adults: 1 })
      .expect(200);
    expect(quote.body).toMatchObject({ bookable: false, reason: 'HOST_BUSY' });
    expect((await second.agent.post('/bookings').send(tour(host.id, overlapping)).expect(409)).body.code).toBe('HOST_BUSY');

    const search = (at: Date) => t.agent().get(`/hosts?durationHours=2&startAt=${encodeURIComponent(at.toISOString())}`).expect(200);
    expect((await search(overlapping)).body.total).toBe(0);
    expect((await search(after(3 * HOUR, startAt))).body.total).toBe(1);
  });

  it('hides a booking from everyone but its two participants', async () => {
    const { guest, id } = await requested();
    const stranger = await t.user('GUEST', 'Mallory');
    await stranger.agent.get(`/bookings/${id}`).expect(404);
    await stranger.agent.get(`/bookings/${id}/messages`).expect(404);
    await stranger.agent.post(`/bookings/${id}/accept`).expect(404);
    await guest.agent.post(`/bookings/${id}/accept`).expect(409);
    await t.agent().get(`/bookings/${id}`).expect(401);
  });
});

describe('cancellations', () => {
  it('refunds everything when the guest cancels a request or cancels a day ahead', async () => {
    const pending = await requested();
    expect((await pending.guest.agent.post(`/bookings/${pending.id}/cancel`).send({}).expect(200)).body.status).toBe('CANCELLED_BY_GUEST');
    expect(ops()).toEqual(['hold', 'release']);

    await t.reset();
    const { guest, host, id, startAt } = await confirmed();
    t.clock.set(after(-24 * HOUR, startAt));
    const res = await guest.agent.post(`/bookings/${id}/cancel`).send({ reason: 'Flight moved' }).expect(200);
    expect(res.body).toMatchObject({ status: 'CANCELLED_BY_GUEST', refundCents: 8400, cancelReason: 'Flight moved' });
    expect(t.provider.operations.at(-1)).toMatchObject({ type: 'refund', amountUzs: 1_008_000 });
    expect((await view(host.agent, id)).payout).toBeNull();
  });

  it('refunds half on a late cancellation and pays the host 70% of the rest', async () => {
    const { guest, host, id, startAt } = await confirmed();
    t.clock.set(after(-10 * HOUR, startAt));
    const res = await guest.agent.post(`/bookings/${id}/cancel`).send({}).expect(200);
    expect(res.body.refundCents).toBe(4200);
    expect(ops()).toEqual(['hold', 'capture', 'refund', 'payout']);
    expect(t.provider.operations[2]?.amountUzs).toBe(504_000);
    expect(t.provider.operations[3]?.amountUzs).toBe(352_800); // $29.40

    const asHost = await view(host.agent, id);
    expect(asHost).toMatchObject({ status: 'CANCELLED_BY_GUEST', hostEarnedCents: 2940, payout: { status: 'SENT' } });
  });

  it('refunds everything and lowers the rating when the host cancels', async () => {
    const { guest, host, id } = await confirmed();
    const res = await host.agent.post(`/bookings/${id}/cancel`).send({}).expect(200);
    expect(res.body.status).toBe('CANCELLED_BY_HOST');
    expect((await view(guest.agent, id)).refundCents).toBe(8400);
    expect(ops()).toEqual(['hold', 'capture', 'refund']);
    expect((await t.agent().get(`/hosts/${host.id}`).expect(200)).body).toMatchObject({ ratingAvg: 1, ratingCount: 0 });
  });

  it('does not allow cancelling a tour that has started', async () => {
    const { guest, host, id, startAt } = await confirmed();
    t.clock.set(after(MINUTE, startAt));
    await guest.agent.post(`/bookings/${id}/cancel`).send({}).expect(409);
    await host.agent.post(`/bookings/${id}/cancel`).send({}).expect(409);
  });
});

describe('after the tour', () => {
  it('completes and pays out by itself 24 hours after the tour ends', async () => {
    const { host, id, startAt } = await confirmed();
    const end = after(3 * HOUR, startAt);

    t.clock.set(after(24 * HOUR - MINUTE, end));
    await t.bookings.sweep();
    expect((await view(host.agent, id)).status).toBe('CONFIRMED');

    t.clock.set(after(24 * HOUR, end));
    await t.bookings.sweep();
    await t.bookings.sweep();
    expect((await view(host.agent, id)).status).toBe('PAID_OUT');
    expect(ops().filter((o) => o === 'payout')).toHaveLength(1);
  });

  it('pays the host for a no-show a day later, unless the guest objects', async () => {
    const { guest, host, id, startAt } = await confirmed();
    t.clock.set(after(29 * MINUTE, startAt));
    await host.agent.post(`/bookings/${id}/no-show`).expect(409);

    t.clock.set(after(30 * MINUTE, startAt));
    const res = await host.agent.post(`/bookings/${id}/no-show`).expect(200);
    expect(res.body).toMatchObject({ status: 'NO_SHOW_GUEST', hostEarnedCents: 5880, payout: { status: 'SCHEDULED' } });
    expect((await view(guest.agent, id)).refundCents).toBe(0);

    t.clock.advance(24 * HOUR - MINUTE);
    await t.bookings.sweep();
    expect(ops()).not.toContain('payout');
    expect((await view(guest.agent, id)).actions).toEqual(['complaint']);

    t.clock.advance(MINUTE);
    await t.bookings.sweep();
    expect((await view(host.agent, id)).payout).toMatchObject({ status: 'SENT' });
    expect((await view(guest.agent, id)).actions).toEqual([]);
  });

  it('freezes the money on a complaint until an admin decides for the guest', async () => {
    const { guest, host, id, startAt } = await confirmed();
    const admin = await t.user('ADMIN');
    t.clock.set(after(HOUR, startAt));

    const res = await guest.agent.post(`/bookings/${id}/complaint`).send({ text: 'The host never came to the meeting point.' }).expect(200);
    expect(res.body.status).toBe('DISPUTED');

    // Neither the timer nor the guest can release the money now.
    t.clock.advance(3 * DAY);
    await t.bookings.sweep();
    await guest.agent.post(`/bookings/${id}/complete`).expect(409);
    expect((await view(host.agent, id)).status).toBe('DISPUTED');
    expect(ops()).toEqual(['hold', 'capture']);

    const open = await admin.agent.get('/admin/complaints').expect(200);
    expect(open.body).toHaveLength(1);
    await guest.agent.post(`/admin/complaints/${open.body[0].id}/decision`).send({ inFavourOf: 'GUEST', resolution: 'Refund' }).expect(403);
    await admin.agent
      .post(`/admin/complaints/${open.body[0].id}/decision`)
      .send({ inFavourOf: 'GUEST', resolution: 'Host confirmed he overslept.' })
      .expect(200);
    await admin.agent.post(`/admin/complaints/${open.body[0].id}/decision`).send({ inFavourOf: 'HOST', resolution: 'Again' }).expect(409);

    expect(await view(guest.agent, id)).toMatchObject({ status: 'REFUNDED', refundCents: 8400 });
    expect(ops()).toEqual(['hold', 'capture', 'refund']);
    expect((await t.agent().get(`/hosts/${host.id}`).expect(200)).body.ratingAvg).toBe(1);
    expect((await admin.agent.get('/admin/complaints?status=RESOLVED').expect(200)).body).toHaveLength(1);
  });

  it('pays the host when the complaint is decided in their favour', async () => {
    const { guest, host, id, startAt } = await confirmed();
    const admin = await t.user('ADMIN');
    t.clock.set(after(HOUR, startAt));
    await guest.agent.post(`/bookings/${id}/complaint`).send({ text: 'I did not like the route we took.' }).expect(200);

    const [complaint] = (await admin.agent.get('/admin/complaints').expect(200)).body;
    await admin.agent
      .post(`/admin/complaints/${complaint.id}/decision`)
      .send({ inFavourOf: 'HOST', resolution: 'The tour took place as agreed.' })
      .expect(200);

    expect(await view(host.agent, id)).toMatchObject({ status: 'PAID_OUT', hostEarnedCents: 5880, payout: { status: 'SENT' } });
    expect((await admin.agent.get('/admin/complaints?status=REJECTED').expect(200)).body).toHaveLength(1);
    expect((await admin.agent.get('/admin/payouts?status=SENT').expect(200)).body).toHaveLength(1);
  });

  it('lets a guest contest a no-show report before the payout goes out', async () => {
    const { guest, host, id, startAt } = await confirmed();
    const admin = await t.user('ADMIN');
    t.clock.set(after(HOUR, startAt));
    await host.agent.post(`/bookings/${id}/no-show`).expect(200);
    await guest.agent.post(`/bookings/${id}/complaint`).send({ text: 'I was there the whole time, the host was not.' }).expect(200);

    t.clock.advance(2 * DAY);
    await t.bookings.sweep();
    expect(ops()).not.toContain('payout');

    const [complaint] = (await admin.agent.get('/admin/complaints').expect(200)).body;
    await admin.agent.post(`/admin/complaints/${complaint.id}/decision`).send({ inFavourOf: 'GUEST', resolution: 'Photos prove it.' }).expect(200);
    expect(await view(guest.agent, id)).toMatchObject({ status: 'REFUNDED', refundCents: 8400 });
    expect((await view(host.agent, id)).payout).toMatchObject({ status: 'CANCELLED' });
    expect(ops()).toEqual(['hold', 'capture', 'refund']);
  });
});
