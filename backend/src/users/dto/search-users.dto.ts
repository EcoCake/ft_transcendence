import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class SearchUsersQuery {
  //"@ali" and "ali" mean the same, the @ is just how the navbar shows it
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/^@/, '') : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  q: string;
}
