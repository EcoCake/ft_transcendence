import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class SearchPostsQuery {
  //?tags=cats,#dogs -> ['cats', 'dogs']: split on commas/spaces, # is optional (old posts saved some without
  //it), lowercased because matching ignores case. a post has to match every tag
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(/[\s,]+/)
          .map((tag) => tag.trim().replace(/^#+/, '').toLowerCase())
          .filter(Boolean)
      : value,
  )
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(24, { each: true })
  tags: string[];
}
