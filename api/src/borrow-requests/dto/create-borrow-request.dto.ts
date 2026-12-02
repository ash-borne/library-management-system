import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsPositive,
} from 'class-validator';

// The books on the user's reading list, e.g. { "bookIds": [1, 13] }
export class CreateBorrowRequestDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  bookIds: number[];
}
