export interface CustomResponse<T = unknown> {
  status: boolean;
  message: string;
  data?: T;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ErrorResponse {
  status: false;
  message: string;
  errors?: ValidationError[];
}