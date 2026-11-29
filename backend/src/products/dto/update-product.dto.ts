import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';

/**
 * Inheritance: PartialType wraps CreateProductDto — all fields become optional.
 * OCP: Adding a field to Create automatically appears in Update.
 */
export class UpdateProductDto extends PartialType(CreateProductDto) {}
