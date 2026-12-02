import { BadRequestException } from '@nestjs/common';
import { ProjectGraphService } from '../project-graph.service';
import type { ProjectEntity } from '../../project.entity';

describe('ProjectGraphService', () => {
  const makeProject = (id: string, title: string): ProjectEntity =>
    ({
      id,
      title,
      slug: id,
      status: 'published',
    }) as unknown as ProjectEntity;

  it('registers projects, manages DAG edges, prevents cycles, and ranks/builds order', () => {
    const graph = new ProjectGraphService();
    const p1 = makeProject('p1', 'Core Auth');
    const p2 = makeProject('p2', 'Admin Portal');
    const p3 = makeProject('p3', 'Analytics');

    graph.registerProject(p1);
    graph.registerProject(p2);
    graph.registerProject(p3);

    expect(graph.findById('p1')).toBe(p1);

    graph.addDependency('p2', 'p1', 'uses');
    graph.addDependency('p3', 'p2', 'extends');

    expect(graph.getDependencies('p2').map((e) => e.to)).toContain('p1');
    expect(Array.from(graph.getAllDependents('p3'))).toEqual(expect.arrayContaining(['p3', 'p2', 'p1']));
    expect(graph.dependencyPath('p3', 'p1')).toEqual(['p3', 'p2', 'p1']);
    expect(graph.buildOrder()).toHaveLength(3);

    // Cycle p1 -> p3 must throw BadRequestException and roll back cleanly
    expect(() => graph.addDependency('p1', 'p3')).toThrow(BadRequestException);
    expect(graph.getDependencies('p1')).not.toContain('p3');

    const ranked = graph.rankByDependents([p1, p2, p3]);
    expect(ranked).toHaveLength(3);

    expect(graph.toJSON()).toBeDefined();

    graph.removeDependency('p3', 'p2');
    expect(graph.getDependencies('p3')).toHaveLength(0);
  });
});
