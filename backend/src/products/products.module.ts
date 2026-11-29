import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductEntity } from './product.entity';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductIndexService } from './dsa/product-index.service';

/**
 * DSA wiring:
 *  - ProductIndexService: LRUCache for hot products + slug Map (O(1) slug routing)
 *                         + Set-based feature deduplication + multiSort/groupBy for listings.
 */
@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity])],
  providers: [ProductsService, ProductIndexService],
  controllers: [ProductsController],
  exports: [ProductsService, ProductIndexService],
})
export class ProductsModule {}
