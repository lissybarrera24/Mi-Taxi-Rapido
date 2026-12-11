export interface User {
  uid: string;
  name: string;
  email: string;
  phoneNumber: string;
  dni: string;
  imageProfile?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface UpdateUserRequest {
  name: string;
  phoneNumber: string;
  dni: string;
  imageProfile: string;
}
