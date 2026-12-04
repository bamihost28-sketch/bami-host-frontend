import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { BASE_API_URL, withColdStartRetry } from './api';

// Backend builds these dicts snake_case, but camelize_response_middleware
// (fastapi_app/middleware/camelize.py) auto-converts every JSON response's
// keys to camelCase — /api/carwash isn't on the middleware's snake_case
// opt-out list. Confirmed against the live response during backend testing.

export interface CarWashStation {
  id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  address?: string | null;
  owner?: string | null;
  members: Array<{ userId: string; email: string; role: 'staff' | 'admin' }>;
  kind?: 'car_wash' | 'charging';
  settings?: { prices?: Record<string, Record<string, number>>; slots?: number; overdueHours?: number };
  opensAt?: string | null;
  closesAt?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  myRole?: 'staff' | 'admin' | null;
}

export interface CreateStationPayload {
  name: string;
  kind?: 'car_wash' | 'charging';
  description?: string;
  address?: string;
  opensAt?: string;
  closesAt?: string;
}
export type UpdateStationPayload = Partial<CreateStationPayload>;

export interface CarWashStationOverview {
  station: { id: string; name: string };
  queueLength: number;
  ordersToday: number;
  completedToday: number;
  revenueToday: number;
  revenue30D: number;
  openTickets: number;
}

export interface CarWashOverviewAll {
  stations: number;
  ordersToday: number;
  revenue30D: number;
  openTickets: number;
}

export interface CarWashStaffMember {
  userId: string;
  email: string;
  name: string | null;
  role: 'staff' | 'admin';
  isActive: boolean | null;
  phone?: string | null;
  canResetPassword?: boolean;
}

export interface AssignStaffPayload {
  name: string;
  email?: string;
  role?: 'staff' | 'admin';
  phone: string;
  sendCredentials?: boolean;
}

export interface CarWashService {
  id: string;
  stationId: string;
  name: string;
  description?: string | null;
  basePrice: number;
  typePrices?: { type: string; price: number }[];
  durationMin: number;
  kind: 'queue' | 'slot';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServicePayload {
  name: string;
  description?: string;
  basePrice: number;
  durationMin?: number;
  kind?: 'queue' | 'slot';
  typePrices?: Record<string, number>;
}
export type UpdateServicePayload = Partial<CreateServicePayload>;

export interface CarWashAddon {
  id: string;
  stationId: string;
  serviceId?: string | null;
  name: string;
  price: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddonPayload {
  serviceId?: string;
  name: string;
  price: number;
}
export type UpdateAddonPayload = Partial<Pick<CreateAddonPayload, 'name' | 'price'>>;

export interface CarWashVehicle {
  id: string;
  userId: string;
  make: string;
  model: string;
  year?: number | null;
  color?: string | null;
  plate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CarWashOrderStatus =
  | 'scheduled' | 'queued' | 'in_wash' | 'drying' | 'ready' | 'completed' | 'cancelled';

export interface CarWashOrder {
  id: string;
  stationId: string;
  userId: string;
  vehicleId: string;
  serviceId: string;
  status: CarWashOrderStatus;
  total: number;
  scheduledAt?: string | null;
  queuedAt?: string | null;
  slotStart?: string | null;
  staffId?: string | null;
  cancelledReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CarWashStatusEvent {
  id: string;
  orderId: string;
  status: string;
  note?: string | null;
  actorId?: string | null;
  at: string;
}

export interface CarWashOrderDetail extends CarWashOrder {
  timeline: CarWashStatusEvent[];
}

export interface CreateOrderPayload {
  stationId: string;
  vehicleId: string;
  serviceId: string;
  addonIds?: string[];
  scheduledAt?: string;
}

export interface CarWashQrPayment {
  id: string;
  orderId: string;
  amount: number;
  expiresAt: string;
  status: 'issued' | 'paid' | 'expired' | 'void';
  staffId: string;
  paidAt?: string | null;
  createdAt: string;
}

export interface IssueQrResponse {
  qrToken: string;
  qrId: string;
  amount: number;
  expiresAt: string;
}

export type CarWashTicketStatus = 'open' | 'resolved' | 'refunded';

export interface CarWashSupportTicket {
  id: string;
  stationId: string;
  userId: string;
  orderId?: string | null;
  subject: string;
  description: string;
  status: CarWashTicketStatus;
  resolutionNote?: string | null;
  refundAmount?: number | null;
  refundTransactionId?: string | null;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketPayload {
  stationId: string;
  orderId?: string;
  subject: string;
  description: string;
}

export interface ResolveTicketPayload {
  resolutionNote?: string;
  refund?: boolean;
  refundAmount?: number;
}

export interface CarWashRecord {
  id: string;
  stationId: string;
  workerId: string;
  workerName?: string | null;
  plate: string;
  photoUrl: string;
  serviceName?: string | null;
  amount: number;
  paymentMethod: 'cash' | 'transfer' | 'pos' | 'none';
  washedAt: string;
  voided: boolean;
  voidReason?: string | null;
  repeatToday: boolean;
  vehicleType?: string | null;
  make?: string | null;
  model?: string | null;
  color?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  listPrice?: number | null;
  belowPrice?: boolean;
}

export const VEHICLE_TYPES: Record<string, string> = {
  saloon: 'Saloon', suv: 'SUV', pickup: 'Pickup', bus: 'Bus', truck: 'Truck', tricycle: 'Keke', motorcycle: 'Motorcycle',
};

export interface CarWashStatistics {
  days: number;
  washes: number;
  amount: number;
  uniqueCars: number;
  returningCars: number;
  belowPrice: number;
  types: { type: string; cars: number }[];
  frequent: { plate: string; visits: number; amount: number; lastVisit: string; vehicleType?: string | null }[];
}

export interface CarWashRecordsResponse {
  success: boolean;
  day: string;
  summary: { cars: number; amount: number; cash: number; transfer: number; pos: number };
  data: CarWashRecord[];
}

export const DEVICE_TYPES: Record<string, string> = { phone: 'Phone', tablet: 'Tablet', powerbank: 'Power bank', laptop: 'Laptop', other: 'Other' };
export const CHARGE_TYPES: Record<string, string> = { standard: 'Standard', fast: 'Fast' };

export interface ChargeTicket {
  id: string;
  workerName?: string | null;
  tag: number;
  slot?: string | null;
  deviceType: string;
  chargeType: string;
  brand?: string | null;
  model?: string | null;
  condition?: string | null;
  color?: string | null;
  photoUrl: string;
  customerName?: string | null;
  customerPhone: string;
  price: number;
  amountPaid?: number | null;
  paymentMethod?: string | null;
  belowPrice: boolean;
  status: 'charging' | 'ready' | 'collected' | 'void';
  receivedAt: string;
  readyAt?: string | null;
  collectedAt?: string | null;
  collectedNote?: string | null;
  voidReason?: string | null;
  overdue: boolean;
}

export interface ChargeTickets {
  success: boolean;
  slots: number;
  summary: { devices: number; amount: number };
  data: ChargeTicket[];
}

export interface ChargeStatistics {
  days: number;
  devices: number;
  collected: number;
  amount: number;
  belowPrice: number;
  averageMinutes: number | null;
  devicesByType: { type: string; count: number }[];
  busyHours: { hour: number; count: number }[];
  returningCustomers: number;
  frequent: { name?: string | null; phone: string; visits: number; amount: number; lastVisit: string }[];
  overdue: ChargeTicket[];
}

export interface BusinessCustomer {
  key: string;
  name?: string | null;
  phone: string;
  visits: number;
  amount: number;
  businesses: string[];
  items: string[];
  lastVisit: string;
  marketingOk: boolean;
}

export interface StationActivityItem { id: string; actorName?: string | null; action: string; summary: string; at: string }

interface ListResponse<T> { success: boolean; count: number; total?: number; data: T[] }
interface ItemResponse<T> { success: boolean; data: T }

export const carWashApi = createApi({
  reducerPath: 'carWashApi',
  baseQuery: withColdStartRetry(fetchBaseQuery({
    baseUrl: BASE_API_URL,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('token');
      if (token) headers.set('authorization', `Bearer ${token}`);
      return headers;
    },
  })),
  tagTypes: ['CarWashStation', 'CarWashStationList', 'CarWashService', 'CarWashAddon',
    'CarWashVehicle', 'CarWashOrder', 'CarWashOrderList', 'CarWashTicket', 'CarWashTicketList', 'CarWashStaff', 'CarWashRecord', 'Charge'],
  endpoints: (builder) => ({
    // ── overview ──────────────────────────────────────────────────────────
    getCarWashOverviewAll: builder.query<ItemResponse<CarWashOverviewAll>, void>({
      query: () => '/api/carwash/overview/all',
    }),
    getCarWashStationOverview: builder.query<ItemResponse<CarWashStationOverview>, string>({
      query: (stationId) => `/api/carwash/stations/${stationId}/overview`,
    }),

    // ── stations ──────────────────────────────────────────────────────────
    getCarWashStations: builder.query<ListResponse<CarWashStation>, { kind?: 'car_wash' | 'charging' } | void>({
      query: (arg) => ({ url: '/api/carwash/stations', params: arg && arg.kind ? { kind: arg.kind } : {} }),
      providesTags: (result) =>
        result
          ? [...result.data.map((s) => ({ type: 'CarWashStation' as const, id: s.id })), { type: 'CarWashStationList' as const, id: 'LIST' }]
          : [{ type: 'CarWashStationList' as const, id: 'LIST' }],
    }),
    getCarWashStation: builder.query<ItemResponse<CarWashStation>, string>({
      query: (id) => `/api/carwash/stations/${id}`,
      providesTags: (r, e, id) => [{ type: 'CarWashStation', id }],
    }),
    createCarWashStation: builder.mutation<ItemResponse<CarWashStation>, CreateStationPayload>({
      query: (body) => ({ url: '/api/carwash/stations', method: 'POST', body }),
      invalidatesTags: [{ type: 'CarWashStationList', id: 'LIST' }],
    }),
    updateCarWashStation: builder.mutation<ItemResponse<CarWashStation>, { id: string; data: UpdateStationPayload }>({
      query: ({ id, data }) => ({ url: `/api/carwash/stations/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (r, e, { id }) => [{ type: 'CarWashStation', id }, { type: 'CarWashStationList', id: 'LIST' }],
    }),
    deleteCarWashStation: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({ url: `/api/carwash/stations/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'CarWashStationList', id: 'LIST' }],
    }),

    // ── daily wash records ────────────────────────────────────────────────
    getCarWashStatistics: builder.query<{ success: boolean; data: CarWashStatistics }, { stationId: string; days: number }>({
      query: ({ stationId, days }) => ({ url: `/api/carwash/stations/${stationId}/statistics`, params: { days } }),
      providesTags: ['CarWashRecord'],
    }),
    getCarWashRecords: builder.query<CarWashRecordsResponse, { stationId: string; day: string }>({
      query: ({ stationId, day }) => ({ url: `/api/carwash/stations/${stationId}/records`, params: day ? { day } : {} }),
      providesTags: ['CarWashRecord'],
    }),
    voidCarWashRecord: builder.mutation<{ success: boolean }, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/api/carwash/records/${id}/void`, method: 'PATCH', body: { reason } }),
      invalidatesTags: ['CarWashRecord'],
    }),

    // ── phone charging ────────────────────────────────────────────────────
    getChargeTickets: builder.query<ChargeTickets, { stationId: string; scope: 'active' | 'day'; day?: string }>({
      query: ({ stationId, scope, day }) => ({ url: `/api/charge/stations/${stationId}/tickets`, params: { scope, ...(day ? { day } : {}) } }),
      providesTags: ['Charge'],
    }),
    voidChargeTicket: builder.mutation<{ success: boolean }, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/api/charge/tickets/${id}/void`, method: 'PATCH', body: { reason } }),
      invalidatesTags: ['Charge'],
    }),
    getChargeStatistics: builder.query<{ success: boolean; data: ChargeStatistics }, { stationId: string; days: number }>({
      query: ({ stationId, days }) => ({ url: `/api/charge/stations/${stationId}/statistics`, params: { days } }),
      providesTags: ['Charge'],
    }),
    getChargeSummary: builder.query<{ success: boolean; data: { available: boolean; text: string | null } }, { stationId: string; days: number }>({
      query: ({ stationId, days }) => ({ url: `/api/charge/stations/${stationId}/ai-summary`, params: { days } }),
    }),
    saveChargeSettings: builder.mutation<{ success: boolean }, { stationId: string; data: { prices: Record<string, Record<string, number>>; slots: number; overdueHours: number } }>({
      query: ({ stationId, data }) => ({ url: `/api/charge/stations/${stationId}/settings`, method: 'PUT', body: data }),
      invalidatesTags: [{ type: 'CarWashStationList', id: 'LIST' }],
    }),

    // ── one person, several businesses ────────────────────────────────────
    getTeamMember: builder.query<{ success: boolean; data: { id: string; name: string; kind: 'car_wash' | 'charging'; assigned: boolean; isOwner: boolean }[] }, string>({
      query: (userId) => `/api/carwash/team/${userId}`,
      providesTags: ['CarWashStaff'],
    }),
    setTeamMember: builder.mutation<{ success: boolean }, { userId: string; stationIds: string[] }>({
      query: ({ userId, stationIds }) => ({ url: `/api/carwash/team/${userId}`, method: 'PUT', body: { stationIds } }),
      invalidatesTags: ['CarWashStaff', { type: 'CarWashStationList', id: 'LIST' }],
    }),

    // ── customers, diary, AI status ───────────────────────────────────────
    getBusinessCustomers: builder.query<{ success: boolean; data: BusinessCustomer[] }, void>({
      query: () => '/api/carwash/customers',
      providesTags: ['CarWashRecord', 'Charge'],
    }),
    draftCustomerMessage: builder.mutation<{ success: boolean; data: { message: string } }, { about: string }>({
      query: (body) => ({ url: '/api/carwash/customers/draft', method: 'POST', body }),
    }),
    sendCustomerMessage: builder.mutation<{ success: boolean; data: { sent: number; chosen: number; skipped: number } }, { message: string; keys: string[] }>({
      query: (body) => ({ url: '/api/carwash/customers/message', method: 'POST', body }),
    }),
    getStationActivity: builder.query<{ success: boolean; day: string; data: StationActivityItem[] }, { stationId: string; day: string }>({
      query: ({ stationId, day }) => ({ url: `/api/carwash/stations/${stationId}/activity`, params: { day } }),
    }),
    getAiStatus: builder.query<{ success: boolean; data: { imageRecognition: boolean; text: boolean } }, void>({
      query: () => '/api/carwash/ai-status',
    }),

    // ── staff ─────────────────────────────────────────────────────────────
    resetCarWashStaffPassword: builder.mutation<
      { success: boolean; data: { name: string; phone?: string | null; tempPassword: string; credentialsSent: boolean } },
      { stationId: string; userId: string }
    >({
      query: ({ stationId, userId }) => ({ url: `/api/carwash/stations/${stationId}/staff/${userId}/reset-password`, method: 'POST' }),
    }),
    getCarWashStaff: builder.query<{ success: boolean; owner: CarWashStaffMember | null; members: CarWashStaffMember[] }, string>({
      query: (stationId) => `/api/carwash/stations/${stationId}/staff`,
      providesTags: (r, e, stationId) => [{ type: 'CarWashStaff', id: stationId }],
    }),
    addCarWashStaff: builder.mutation<{ success: boolean; message: string; data: any }, { stationId: string; data: AssignStaffPayload }>({
      query: ({ stationId, data }) => ({ url: `/api/carwash/stations/${stationId}/staff`, method: 'POST', body: data }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashStaff', id: stationId }],
    }),
    removeCarWashStaff: builder.mutation<{ success: boolean; message: string }, { stationId: string; userId: string }>({
      query: ({ stationId, userId }) => ({ url: `/api/carwash/stations/${stationId}/staff/${userId}`, method: 'DELETE' }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashStaff', id: stationId }],
    }),

    // ── services & addons ─────────────────────────────────────────────────
    getCarWashServices: builder.query<ListResponse<CarWashService>, string>({
      query: (stationId) => `/api/carwash/stations/${stationId}/services`,
      providesTags: (r, e, stationId) => [{ type: 'CarWashService', id: stationId }],
    }),
    createCarWashService: builder.mutation<ItemResponse<CarWashService>, { stationId: string; data: CreateServicePayload }>({
      query: ({ stationId, data }) => ({ url: `/api/carwash/stations/${stationId}/services`, method: 'POST', body: data }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashService', id: stationId }],
    }),
    updateCarWashService: builder.mutation<ItemResponse<CarWashService>, { id: string; stationId: string; data: UpdateServicePayload }>({
      query: ({ id, data }) => ({ url: `/api/carwash/services/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashService', id: stationId }],
    }),
    deleteCarWashService: builder.mutation<{ success: boolean; message: string }, { id: string; stationId: string }>({
      query: ({ id }) => ({ url: `/api/carwash/services/${id}`, method: 'DELETE' }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashService', id: stationId }],
    }),

    getCarWashAddons: builder.query<ListResponse<CarWashAddon>, string>({
      query: (stationId) => `/api/carwash/stations/${stationId}/addons`,
      providesTags: (r, e, stationId) => [{ type: 'CarWashAddon', id: stationId }],
    }),
    createCarWashAddon: builder.mutation<ItemResponse<CarWashAddon>, { stationId: string; data: CreateAddonPayload }>({
      query: ({ stationId, data }) => ({ url: `/api/carwash/stations/${stationId}/addons`, method: 'POST', body: data }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashAddon', id: stationId }],
    }),
    updateCarWashAddon: builder.mutation<ItemResponse<CarWashAddon>, { id: string; stationId: string; data: UpdateAddonPayload }>({
      query: ({ id, data }) => ({ url: `/api/carwash/addons/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashAddon', id: stationId }],
    }),
    deleteCarWashAddon: builder.mutation<{ success: boolean; message: string }, { id: string; stationId: string }>({
      query: ({ id }) => ({ url: `/api/carwash/addons/${id}`, method: 'DELETE' }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashAddon', id: stationId }],
    }),

    // ── vehicles (customer self-service — kept for the eventual mobile rewiring) ──
    getMyCarWashVehicles: builder.query<ListResponse<CarWashVehicle>, void>({
      query: () => '/api/carwash/vehicles/my',
      providesTags: [{ type: 'CarWashVehicle', id: 'LIST' }],
    }),
    createCarWashVehicle: builder.mutation<ItemResponse<CarWashVehicle>, { make: string; model: string; year?: number; color?: string; plate: string }>({
      query: (body) => ({ url: '/api/carwash/vehicles', method: 'POST', body }),
      invalidatesTags: [{ type: 'CarWashVehicle', id: 'LIST' }],
    }),

    // ── orders ────────────────────────────────────────────────────────────
    getMyCarWashOrders: builder.query<ListResponse<CarWashOrder>, { status?: string; page?: number; limit?: number } | void>({
      query: (params) => ({ url: '/api/carwash/orders/my', params: params || {} }),
      providesTags: [{ type: 'CarWashOrderList', id: 'MINE' }],
    }),
    getCarWashStationOrders: builder.query<ListResponse<CarWashOrder>, { stationId: string; status?: string; page?: number; limit?: number }>({
      query: ({ stationId, ...params }) => ({ url: `/api/carwash/stations/${stationId}/orders`, params }),
      providesTags: (result, error, { stationId }) =>
        result
          ? [...result.data.map((o) => ({ type: 'CarWashOrder' as const, id: o.id })), { type: 'CarWashOrderList' as const, id: stationId }]
          : [{ type: 'CarWashOrderList' as const, id: stationId }],
    }),
    getCarWashOrder: builder.query<ItemResponse<CarWashOrderDetail>, string>({
      query: (id) => `/api/carwash/orders/${id}`,
      providesTags: (r, e, id) => [{ type: 'CarWashOrder', id }],
    }),
    createCarWashOrder: builder.mutation<ItemResponse<CarWashOrder>, CreateOrderPayload>({
      query: (body) => ({ url: '/api/carwash/orders', method: 'POST', body }),
      invalidatesTags: [{ type: 'CarWashOrderList', id: 'MINE' }],
    }),
    updateCarWashOrderStatus: builder.mutation<ItemResponse<CarWashOrder>, { id: string; stationId: string; status: CarWashOrderStatus; note?: string }>({
      query: ({ id, status, note }) => ({ url: `/api/carwash/orders/${id}/status`, method: 'PATCH', body: { status, note } }),
      invalidatesTags: (r, e, { id, stationId }) => [{ type: 'CarWashOrder', id }, { type: 'CarWashOrderList', id: stationId }],
    }),
    cancelCarWashOrder: builder.mutation<ItemResponse<CarWashOrder>, { id: string; stationId?: string; reason?: string }>({
      query: ({ id, reason }) => ({ url: `/api/carwash/orders/${id}/cancel`, method: 'POST', body: { reason } }),
      invalidatesTags: (r, e, { id, stationId }) => [{ type: 'CarWashOrder', id }, { type: 'CarWashOrderList', id: stationId || 'MINE' }],
    }),

    // ── QR payment ────────────────────────────────────────────────────────
    issueCarWashQr: builder.mutation<ItemResponse<IssueQrResponse>, string>({
      query: (orderId) => ({ url: `/api/carwash/orders/${orderId}/qr/issue`, method: 'POST' }),
    }),
    getCarWashQrStatus: builder.query<ItemResponse<CarWashQrPayment>, string>({
      query: (qrId) => `/api/carwash/qr/${qrId}`,
    }),
    scanCarWashQr: builder.mutation<{ success: boolean; message: string; data: { amountPaid: number; newWalletBalance: number; transactionId: string } }, string>({
      query: (qrToken) => ({ url: '/api/carwash/qr/scan', method: 'POST', body: { qrToken } }),
    }),

    // ── support tickets ───────────────────────────────────────────────────
    getMyCarWashTickets: builder.query<ListResponse<CarWashSupportTicket>, void>({
      query: () => '/api/carwash/support-tickets/my',
      providesTags: [{ type: 'CarWashTicketList', id: 'MINE' }],
    }),
    getCarWashStationTickets: builder.query<ListResponse<CarWashSupportTicket>, { stationId: string; status?: string }>({
      query: ({ stationId, status }) => ({ url: `/api/carwash/stations/${stationId}/support-tickets`, params: status ? { status } : {} }),
      providesTags: (r, e, { stationId }) => [{ type: 'CarWashTicketList', id: stationId }],
    }),
    createCarWashTicket: builder.mutation<ItemResponse<CarWashSupportTicket>, CreateTicketPayload>({
      query: (body) => ({ url: '/api/carwash/support-tickets', method: 'POST', body }),
      invalidatesTags: [{ type: 'CarWashTicketList', id: 'MINE' }],
    }),
    resolveCarWashTicket: builder.mutation<ItemResponse<CarWashSupportTicket>, { id: string; stationId: string; data: ResolveTicketPayload }>({
      query: ({ id, data }) => ({ url: `/api/carwash/support-tickets/${id}/resolve`, method: 'PATCH', body: data }),
      invalidatesTags: (r, e, { stationId }) => [{ type: 'CarWashTicketList', id: stationId }],
    }),
  }),
});

export const {
  useGetCarWashOverviewAllQuery,
  useGetCarWashStationOverviewQuery,
  useGetCarWashStationsQuery,
  useGetCarWashRecordsQuery,
  useGetChargeTicketsQuery,
  useVoidChargeTicketMutation,
  useGetChargeStatisticsQuery,
  useGetChargeSummaryQuery,
  useSaveChargeSettingsMutation,
  useGetCarWashStatisticsQuery,
  useVoidCarWashRecordMutation,
  useGetCarWashStationQuery,
  useCreateCarWashStationMutation,
  useUpdateCarWashStationMutation,
  useDeleteCarWashStationMutation,
  useGetCarWashStaffQuery,
  useAddCarWashStaffMutation,
  useGetBusinessCustomersQuery,
  useDraftCustomerMessageMutation,
  useSendCustomerMessageMutation,
  useGetStationActivityQuery,
  useGetAiStatusQuery,
  useGetTeamMemberQuery,
  useSetTeamMemberMutation,
  useResetCarWashStaffPasswordMutation,
  useRemoveCarWashStaffMutation,
  useGetCarWashServicesQuery,
  useCreateCarWashServiceMutation,
  useUpdateCarWashServiceMutation,
  useDeleteCarWashServiceMutation,
  useGetCarWashAddonsQuery,
  useCreateCarWashAddonMutation,
  useUpdateCarWashAddonMutation,
  useDeleteCarWashAddonMutation,
  useGetMyCarWashVehiclesQuery,
  useCreateCarWashVehicleMutation,
  useGetMyCarWashOrdersQuery,
  useGetCarWashStationOrdersQuery,
  useGetCarWashOrderQuery,
  useCreateCarWashOrderMutation,
  useUpdateCarWashOrderStatusMutation,
  useCancelCarWashOrderMutation,
  useIssueCarWashQrMutation,
  useGetCarWashQrStatusQuery,
  useScanCarWashQrMutation,
  useGetMyCarWashTicketsQuery,
  useGetCarWashStationTicketsQuery,
  useCreateCarWashTicketMutation,
  useResolveCarWashTicketMutation,
} = carWashApi;
