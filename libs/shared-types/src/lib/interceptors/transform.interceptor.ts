import { ApiResponseDto } from "../dto/api/apiResponse.dto";
import {Injectable, NestInterceptor, ExecutionContext, CallHandler} from '@nestjs/common';
import { Observable, map } from "rxjs";

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponseDto<T>> {
    intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponseDto<T>> {
      const request = context.switchToHttp().getRequest();
      return next.handle().pipe(
        map(data => ({
          success: true,
          data,
          timestamp: new Date().toISOString(),
          path: request.url,
        }))
      )
    }
  }
