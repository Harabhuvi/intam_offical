import { PageTreeService } from '../page-tree.service';
import type { PageEntity } from '../../page.entity';

describe('PageTreeService', () => {
  const makePage = (id: string, title: string): PageEntity =>
    ({
      id,
      title,
      slug: title.toLowerCase().replace(/\s+/g, '-'),
      status: 'published',
    }) as unknown as PageEntity;

  it('loads, finds, updates existing nodes, moves, and builds breadcrumbs, subtrees, and sitemap', () => {
    const tree = new PageTreeService();
    const home = makePage('p-home', 'Home');
    const services = makePage('p-services', 'Services');
    const cloud = makePage('p-cloud', 'Cloud');

    tree.loadPage(home);
    tree.loadPage(services, 'p-home');
    tree.loadPage(cloud, 'p-services');

    expect(tree.treeSize).toBeGreaterThanOrEqual(4); // root + 3 pages
    expect(tree.findPage('p-cloud')?.title).toBe('Cloud');

    // Updating an already-loaded page keeps size stable and refreshes label
    tree.loadPage(makePage('p-cloud', 'Cloud Solutions'), 'p-services');
    expect(tree.findPage('p-cloud')?.title).toBe('Cloud Solutions');

    expect(tree.getBreadcrumb('p-cloud').length).toBeGreaterThanOrEqual(3);
    expect(tree.getSubtree('p-home')?.children).toBeDefined();
    expect(tree.getSiteMap()?.children.length).toBeGreaterThanOrEqual(1);
    expect(tree.getChildren('p-home')).toHaveLength(1);
    expect(tree.getChildren()).toHaveLength(1);

    tree.movePage('p-cloud', 'root');
    expect(tree.getChildren().some((n) => n.id === 'p-cloud')).toBe(true);
    expect(tree.getChildren('p-home')).toHaveLength(1);
  });

  it('supports undo and redo for addPage commands', async () => {
    const tree = new PageTreeService();
    const about = makePage('p-about', 'About');

    expect(tree.canUndo).toBe(false);
    expect(tree.canRedo).toBe(false);

    await tree.addPage(about);
    expect(tree.canUndo).toBe(true);
    expect(tree.findPage('p-about')).toBeDefined();

    await tree.undo();
    expect(tree.findPage('p-about')).toBeUndefined();
    expect(tree.canRedo).toBe(true);

    await tree.redo();
    expect(tree.findPage('p-about')).toBeDefined();
  });
});
