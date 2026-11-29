import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectEntity } from './project.entity';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { ProjectGraphService } from './dsa/project-graph.service';

/**
 * DSA wiring:
 *  - ProjectGraphService: DirectedGraph<Project> for inter-project dependency relationships.
 *                         Cycle detection (3-colour DFS) on every addDependency call.
 *                         Kahn's topological sort for build-order computation.
 *                         LRUCache on topoSort result to avoid re-computation.
 */
@Module({
  imports: [TypeOrmModule.forFeature([ProjectEntity])],
  providers: [ProjectsService, ProjectGraphService],
  controllers: [ProjectsController],
  exports: [ProjectsService, ProjectGraphService],
})
export class ProjectsModule {}
