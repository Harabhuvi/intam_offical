import { CommandStack } from '../command-stack';

describe('CommandStack (Undo/Redo)', () => {
  let stack: CommandStack<string>;
  let state: string;

  beforeEach(() => {
    stack = new CommandStack<string>(10);
    state = 'initial';
  });

  function makeCommand(newVal: string, oldVal: string) {
    return {
      description: `set to "${newVal}"`,
      execute: () => { state = newVal; return newVal; },
      undo:    () => { state = oldVal; },
    };
  }

  it('execute() should run command and update state', async () => {
    await stack.execute(makeCommand('hello', 'initial'));
    expect(state).toBe('hello');
  });

  it('undo() should revert to previous state', async () => {
    await stack.execute(makeCommand('hello', 'initial'));
    await stack.undo();
    expect(state).toBe('initial');
  });

  it('redo() should re-apply the undone command', async () => {
    await stack.execute(makeCommand('hello', 'initial'));
    await stack.undo();
    await stack.redo();
    expect(state).toBe('hello');
  });

  it('executing a new command clears the redo stack', async () => {
    await stack.execute(makeCommand('hello', 'initial'));
    await stack.undo();
    await stack.execute(makeCommand('world', 'initial'));
    expect(stack.canRedo).toBe(false);
  });

  it('canUndo / canRedo reflect stack state correctly', async () => {
    expect(stack.canUndo).toBe(false);
    expect(stack.canRedo).toBe(false);
    await stack.execute(makeCommand('a', 'initial'));
    expect(stack.canUndo).toBe(true);
    await stack.undo();
    expect(stack.canRedo).toBe(true);
  });

  it('undo() on empty stack should not throw', async () => {
    await expect(stack.undo()).resolves.not.toThrow();
  });

  it('redo() on empty stack should not throw', async () => {
    await expect(stack.redo()).resolves.not.toThrow();
  });

  it('should enforce maxHistory limit', async () => {
    const smallStack = new CommandStack<string>(3);
    for (let i = 0; i < 5; i++) {
      await smallStack.execute({ description: `cmd${i}`, execute: () => `v${i}`, undo: () => {} });
    }
    // History is capped at 3
    expect(smallStack.undoHistory.length).toBe(3);
  });
});
