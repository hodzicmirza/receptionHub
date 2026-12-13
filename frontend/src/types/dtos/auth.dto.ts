export interface LoginDto {
  username: string;
  password: string;
}

export interface TokenDto {
  token: string;
  expiresAt: string; // ISO datetime string
  type: string;    // "Bearer"
  firstName: string;
  lastName: string;
  username: string;
  role: string; // StaffRole
}

export type LoginResponseDto = TokenDto;