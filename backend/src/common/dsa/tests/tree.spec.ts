import { Tree } from '../tree';

interface PageData { title: string; slug: string; }

describe('Tree (N-Ary)', () => {
  let tree: Tree<PageData>;

  beforeEach(() => {
    tree = new Tree<PageData>();
    tree.setRoot('root', { title: 'Root', slug: '' });
    tree.addNode('root',   'about',   { title: 'About',   slug: 'about' });
    tree.addNode('root',   'services',{ title: 'Services', slug: 'services' });
    tree.addNode('about',  'team',    { title: 'Team',     slug: 'about/team' });
    tree.addNode('services','web-dev',{ title: 'Web Dev',  slug: 'services/web-dev' });
  });

  it('findById() should return node in O(1)', () => {
    const node = tree.findById('team');
    expect(node?.data.title).toBe('Team');
  });

  it('findById() should return undefined for missing node', () => {
    expect(tree.findById('missing')).toBeUndefined();
  });

  it('pathTo() should return ancestor chain in correct order', () => {
    const path = tree.pathTo('team');
    expect(path.map((n) => n.id)).toEqual(['root', 'about', 'team']);
  });

  it('node.getAncestorIds() should return ids without self', () => {
    const node = tree.findById('team')!;
    expect(node.getAncestorIds()).toEqual(['root', 'about']);
  });

  it('DFS traversal should visit nodes in pre-order', () => {
    const result = tree.dfs();
    expect(result[0].title).toBe('Root');
    // about and its child team should appear before services
    const aboutIdx = result.findIndex((n) => n.title === 'About');
    const teamIdx  = result.findIndex((n) => n.title === 'Team');
    expect(teamIdx).toBeGreaterThan(aboutIdx);
  });

  it('move() should re-parent a node', () => {
    tree.move('team', 'services');
    const node = tree.findById('team')!;
    expect(node.parent?.id).toBe('services');
  });

  it('remove() should delete node and all descendants from index', () => {
    tree.addNode('about', 'about-child', { title: 'Child', slug: 'c' });
    tree.remove('about');
    expect(tree.findById('about')).toBeUndefined();
    expect(tree.findById('team')).toBeUndefined();
    expect(tree.findById('about-child')).toBeUndefined();
  });

  it('should throw when adding duplicate node id', () => {
    expect(() => tree.addNode('root', 'about', { title: 'dup', slug: 'dup' }))
      .toThrow(/already exists/);
  });

  it('toSerializable() should produce correct nested structure', () => {
    const ser = tree.toSerializable()!;
    expect(ser.children.length).toBe(2);
    const aboutSer = ser.children.find((c) => c.id === 'about')!;
    expect(aboutSer.children[0].id).toBe('team');
    expect(aboutSer.children[0].depth).toBe(2);
  });
});
