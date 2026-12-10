export class WalletProvider {
  async getBalance() {
    throw new Error('Not implemented');
  }
  async debit(_units, _txId, _meta) {
    throw new Error('Not implemented');
  }
  async credit(_units, _txId, _meta) {
    throw new Error('Not implemented');
  }
  async history() {
    throw new Error('Not implemented');
  }
}
