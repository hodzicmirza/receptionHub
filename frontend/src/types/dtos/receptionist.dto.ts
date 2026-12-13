export enum StaffRole {
  Admin = 1,
  Receptionist = 2,
}

export const StaffRoleValues = {
  Admin: StaffRole.Admin,
  Receptionist: StaffRole.Receptionist,
};

// The backend list returns the role as text ("Admin"), but create/update expect a number
export const normalizeRole = (p: unknown): StaffRole =>
  p === "Admin" || p === StaffRole.Admin || p === "1" ? StaffRole.Admin : StaffRole.Receptionist;

export interface ReceptionistDto {
  receptionistId: number;
  firstName: string;
  lastName: string;
  username: string;
  email?: string;
  phoneNumber?: string;
  role: StaffRole;
  isActive: boolean;
  accountCreatedAt: string;
  lastLogin?: string;
  profileImage?: string;
  note?: string;
}

export interface CreateReceptionistDto {
  firstName: string;
  lastName: string;
  username: string;
  email?: string;
  phoneNumber?: string;
  role: StaffRole;
  password: string;
  profileImage?: string;
  note?: string;
}

export interface UpdateReceptionistDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  role?: StaffRole;
  isActive?: boolean;
  profileImage?: string;
  note?: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}