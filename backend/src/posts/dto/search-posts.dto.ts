import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsString,
  MaxLength,
  IsIn,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';

export const SEARCH_SORTS = ['newest', 'oldest', 'popular'] as const;
export type SearchSort = (typeof SEARCH_SORTS)[number];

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

  @IsOptional()
  @IsIn(SEARCH_SORTS)
  sort?: SearchSort;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? Number(value) : value))
  @IsInt()
  @Min(0)
  offset?: number; //how many results the frontend already has (url gives a string, made a number)

}
