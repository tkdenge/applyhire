import type { Response } from 'express';
import { ResponseCode } from '@/types/enum/code-enum';
import type { CustomResponse, ErrorResponse, ValidationError } from '@/types/response.interface';

const handleError = (res: Response, message: string, statusCode: ResponseCode = ResponseCode.BAD_REQUEST, errors?: ValidationError[]): Response<ErrorResponse> => {
  const response: ErrorResponse = {
    status: false,
    message,
    ...(errors ? { errors } : {}),
  };

  return res.status(statusCode).json(response);
};

const handleSuccess = <T>(res: Response, message: string, data: T, statusCode: ResponseCode = ResponseCode.SUCCESS): Response<CustomResponse<T>> => {
  const response: CustomResponse<T> = {
    status: true,
    message,
    data,
  };

  return res.status(statusCode).json(response);
};

const Utility = {
  handleError,
  handleSuccess,
};

export default Utility;