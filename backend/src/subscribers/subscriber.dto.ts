import { IsEmail, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import type { SubscriberStatus } from '../entities/subscriber.entity';

export class CreateSubscriberDto {
  @IsEmail()
  @MaxLength(180)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  source?: string;
}

export class UnsubscribeDto {
  @IsEmail()
  @MaxLength(180)
  email: string;
}

export class UpdateSubscriberDto {
  @IsIn(['active', 'unsubscribed'])
  status: SubscriberStatus;
}
