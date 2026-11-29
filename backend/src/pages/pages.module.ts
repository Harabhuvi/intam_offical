import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PageEntity } from './page.entity';
import { PagesService } from './pages.service';
import { PagesController } from './pages.controller';
import { PageTreeService } from './dsa/page-tree.service';

/**
 * DSA wiring:
 *  - PageTreeService: N-ary Tree with nodeIndex Map (O(1) find) for the hierarchical CMS menu.
 *                     CommandStack for undo/redo of structural page-tree edits.
 *                     Breadcrumb generation via tree.pathTo() — O(depth).
 */
@Module({
  imports: [TypeOrmModule.forFeature([PageEntity])],
  providers: [PagesService, PageTreeService],
  controllers: [PagesController],
  exports: [PagesService, PageTreeService],
})
export class PagesModule {}
