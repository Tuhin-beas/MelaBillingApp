import { apiRequest } from './apiClient';

export interface LoginPayload {
  mobileNumber: string;
  pin: string;
  role: string;
  melaName: string;
}

export interface BackendAuthUser {
  id: string;
  mobileNumber: string;
  userCode: string | null;
  fullName: string;
  artisanName: string;
  role: string;
  roleCode: string;
  shopId: string;
  stallNo: string;
  shgName: string | null;
  melaName: string;
  assignedMela: string;
  lastLoginAt: string | null;
}

export interface LoginSuccessData {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: BackendAuthUser;
}

export async function loginWithBackend(
  payload: LoginPayload,
): Promise<LoginSuccessData> {
  return apiRequest<LoginSuccessData>('/auth/login', {
    method: 'POST',
    body: payload,
    networkErrorMessage:
      'Unable to connect to authentication server. Please verify the backend is running.',
  });
}
