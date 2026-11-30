import type {
  AppNotification,
  Application,
  OpenRequestForHost,
  ChatMessage,
  CreateRequestInput,
  Guest,
  Host,
  HostEarnings,
  HostPrivate,
  HostProfileUpdate,
  HostSearchFilters,
  RegisterInput,
  Review,
  Session,
  TourRequest,
} from "./types";

export interface Me {
  session: Session;
  guest?: Guest;
  host?: HostPrivate;
}

/**
 * Everything the frontend needs from the backend. Two implementations:
 * mock.ts (in-browser, for building and demos) and http.ts (the real backend,
 * see docs/API_CONTRACT.md). Pages only ever talk to this interface.
 */
export interface LokafyApi {
  mode: "mock" | "http";

  // auth
  login(email: string, password: string): Promise<Session>;
  register(input: RegisterInput): Promise<Session>;
  me(): Promise<Me | null>;
  logout(): Promise<void>;

  // catalogue (public)
  listHosts(filters: HostSearchFilters): Promise<Host[]>;
  getHost(id: string): Promise<Host | null>;
  listReviews(hostId: string): Promise<Review[]>;

  // requests: the guest posts an open request (city, language, wishes);
  // every host in that city is notified and may apply; the guest approves one.
  createRequest(input: CreateRequestInput): Promise<TourRequest>;
  listMyRequests(): Promise<TourRequest[]>;
  getRequest(id: string): Promise<TourRequest | null>;
  similarHosts(requestId: string): Promise<Host[]>;
  /** Guest: all applicants of their request. Host: only their own application. */
  listApplications(requestId: string): Promise<Application[]>;
  /** Guest approves one applicant: request confirmed, payment taken, contacts open. */
  approveApplication(requestId: string, applicationId: string): Promise<TourRequest>;

  // guest actions
  cancelRequest(id: string): Promise<TourRequest>;
  confirmTourCompleted(id: string): Promise<TourRequest>;
  reviewRequest(id: string, rating: number, text: string): Promise<TourRequest>;
  tip(id: string, usd: number): Promise<TourRequest>;
  complain(id: string, text: string): Promise<TourRequest>;

  // chat (in-app only until confirmed; phone numbers are masked before that)
  listMessages(requestId: string): Promise<ChatMessage[]>;
  sendMessage(requestId: string, text: string): Promise<ChatMessage>;

  // host actions
  setActiveNow(active: boolean): Promise<HostPrivate>;
  /** Open requests in the host's city they can still apply to (or already applied to). */
  listOpenRequestsForHost(): Promise<OpenRequestForHost[]>;
  applyToRequest(requestId: string, message?: string): Promise<Application>;
  withdrawApplication(requestId: string): Promise<void>;
  hostCancel(id: string): Promise<TourRequest>;
  markGuestNoShow(id: string): Promise<TourRequest>;
  getEarnings(): Promise<HostEarnings>;
  updateHostProfile(patch: HostProfileUpdate): Promise<HostPrivate>;

  // notifications
  listNotifications(): Promise<AppNotification[]>;
  markNotificationsRead(): Promise<void>;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message?: string
  ) {
    super(message ?? code);
  }
}
