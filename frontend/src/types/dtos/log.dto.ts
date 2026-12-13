export enum LogType {
  Info = 0,
  Warning = 1,
  Error = 2,
  Debug = 3,
  Audit = 4,
  Http = 5,
  Exception = 6
}

export interface LogDto {
  id: number;
  time: string;
  type: LogType;
  message: string;
  details?: string;
  source?: string;
  receptionistId?: number;
  guestId?: number;
  username?: string;
  httpMethod?: string;
  path?: string;
  statusCode?: number;
  ipAddress?: string;
  userAgent?: string;
  headers?: string;
  requestBody?: string;
  durationMs?: number;
  exceptionType?: string;
  stackTrace?: string;
  traceId?: string;
  sessionId?: string;
  extraData?: string;
}