import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiPropertyOptional({
    description: 'Optional fallback when not using httpOnly refresh_token cookie',
  })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
