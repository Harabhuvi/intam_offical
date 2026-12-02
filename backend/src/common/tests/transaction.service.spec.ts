import { TransactionService } from '../services/transaction.service';

describe('TransactionService', () => {
  it('executes standard and SERIALIZABLE transactions and propagates failures', async () => {
    const fakeEm = { save: jest.fn() } as any;
    const transaction = jest.fn(async (...args: any[]) => {
      const cb = typeof args[0] === 'function' ? args[0] : args[1];
      return cb(fakeEm);
    });
    const tx = new TransactionService({ transaction } as any);

    const a = await tx.run(async (em) => ({ ok: em === fakeEm }));
    const b = await tx.runSerializable(async (em) => ({ iso: em === fakeEm }));

    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ iso: true });
    expect(transaction).toHaveBeenNthCalledWith(2, 'SERIALIZABLE', expect.any(Function));

    await expect(
      tx.run(async () => {
        throw new Error('rollback me');
      }),
    ).rejects.toThrow('rollback me');
  });
});
