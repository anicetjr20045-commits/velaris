/**
 * Accès à Postgres par PostgREST (clé secrète du projet, rôle service_role).
 * Le moteur n'appelle que des fonctions SQL (§ 6.8, migration 20261005) : chaque opération
 * est atomique côté base. Aucun SQL n'est construit ici.
 */

export interface EngineCreditDebitResult {
  ok: boolean;
  error?: string;
  newBalance?: number;
  refund?: () => Promise<void>;
}

export interface Db {
  rpc<T>(fn: string, args: Record<string, unknown>): Promise<T>;
  queryTable?<T>(table: string, queryParams?: string): Promise<T>;
  insertRow?<T>(table: string, row: Record<string, unknown>): Promise<T>;
  updateRows?<T>(table: string, matchQuery: string, data: Record<string, unknown>): Promise<T>;
  deleteRows?<T>(table: string, matchQuery: string): Promise<T>;
  debitUserCredits?(
    userId: string,
    amount: number,
    reason: string,
    kind?: string,
  ): Promise<EngineCreditDebitResult>;
}

export class DbError extends Error {
  constructor(message: string, readonly status: number | null, readonly retryable: boolean) {
    super(message);
  }
}

export interface RestDbOptions {
  url: string;
  secretKey: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class RestDb implements Db {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(private readonly opts: RestDbOptions) {
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 25_000;
  }

  async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.opts.url}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: {
          apikey: this.opts.secretKey,
          Authorization: `Bearer ${this.opts.secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new DbError(`rpc ${fn} : réseau (${(err as Error).name})`, null, true);
    }
    const text = await res.text();
    if (!res.ok) {
      // 5xx / 429 : la base ou le réseau ; 4xx : erreur de contrat (ne pas réessayer en boucle)
      const retryable = res.status >= 500 || res.status === 429;
      throw new DbError(`rpc ${fn} : HTTP ${res.status} ${text.slice(0, 300)}`, res.status, retryable);
    }
    return (text ? JSON.parse(text) : null) as T;
  }

  async queryTable<T>(table: string, queryParams = ''): Promise<T> {
    const q = queryParams ? `?${queryParams}` : '';
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.opts.url}/rest/v1/${table}${q}`, {
        method: 'GET',
        headers: {
          apikey: this.opts.secretKey,
          Authorization: `Bearer ${this.opts.secretKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new DbError(`query ${table} : réseau (${(err as Error).name})`, null, true);
    }
    const text = await res.text();
    if (!res.ok) {
      throw new DbError(`query ${table} : HTTP ${res.status} ${text.slice(0, 300)}`, res.status, res.status >= 500);
    }
    return (text ? JSON.parse(text) : null) as T;
  }

  async insertRow<T>(table: string, row: Record<string, unknown>): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.opts.url}/rest/v1/${table}`, {
        method: 'POST',
        headers: {
          apikey: this.opts.secretKey,
          Authorization: `Bearer ${this.opts.secretKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          Accept: 'application/json',
        },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new DbError(`insert ${table} : réseau (${(err as Error).name})`, null, true);
    }
    const text = await res.text();
    if (!res.ok) {
      throw new DbError(`insert ${table} : HTTP ${res.status} ${text.slice(0, 300)}`, res.status, res.status >= 500);
    }
    const data = text ? JSON.parse(text) : null;
    return (Array.isArray(data) ? data[0] : data) as T;
  }

  async updateRows<T>(table: string, matchQuery: string, data: Record<string, unknown>): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.opts.url}/rest/v1/${table}?${matchQuery}`, {
        method: 'PATCH',
        headers: {
          apikey: this.opts.secretKey,
          Authorization: `Bearer ${this.opts.secretKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          Accept: 'application/json',
        },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new DbError(`update ${table} : réseau (${(err as Error).name})`, null, true);
    }
    const text = await res.text();
    if (!res.ok) {
      throw new DbError(`update ${table} : HTTP ${res.status} ${text.slice(0, 300)}`, res.status, res.status >= 500);
    }
    return (text ? JSON.parse(text) : null) as T;
  }

  async deleteRows<T>(table: string, matchQuery: string): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.opts.url}/rest/v1/${table}?${matchQuery}`, {
        method: 'DELETE',
        headers: {
          apikey: this.opts.secretKey,
          Authorization: `Bearer ${this.opts.secretKey}`,
          Prefer: 'return=representation',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new DbError(`delete ${table} : réseau (${(err as Error).name})`, null, true);
    }
    const text = await res.text();
    if (!res.ok) {
      throw new DbError(`delete ${table} : HTTP ${res.status} ${text.slice(0, 300)}`, res.status, res.status >= 500);
    }
    return (text ? JSON.parse(text) : []) as T;
  }

  async debitUserCredits(
    userId: string,
    amount: number,
    reason: string,
    kind = 'whatsapp_automation',
  ): Promise<EngineCreditDebitResult> {
    if (!userId || amount <= 0) return { ok: true };
    const headers = {
      apikey: this.opts.secretKey,
      Authorization: `Bearer ${this.opts.secretKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    try {
      const userRes = await this.fetchImpl(`${this.opts.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!userRes.ok) {
        return { ok: false, error: `auth_lookup_failed_${userRes.status}` };
      }
      const userData = (await userRes.json()) as { user_metadata?: Record<string, unknown> };
      const meta = userData?.user_metadata || {};
      const currentBalance = Math.round((Number(meta.credits) || 0) * 100) / 100;
      if (currentBalance < amount) {
        return { ok: false, error: `insufficient_credits (${currentBalance} < ${amount})` };
      }
      const newBalance = Math.max(0, Math.round((currentBalance - amount) * 100) / 100);
      const updRes = await this.fetchImpl(`${this.opts.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          user_metadata: {
            ...meta,
            credits: newBalance,
            updated_at: new Date().toISOString(),
          },
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!updRes.ok) {
        return { ok: false, error: `credit_update_failed_${updRes.status}` };
      }
      await this.insertRow('credit_transactions', {
        user_id: userId,
        amount_cfa: 0,
        credits_added: -amount,
        balance_after: newBalance,
        transaction_ref: `DEBIT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        payment_provider: 'STUDIO',
        status: 'SUCCESS',
        kind,
        reason: reason.slice(0, 120),
      }).catch(() => undefined);

      const refund = async () => {
        try {
          const rRes = await this.fetchImpl(`${this.opts.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
            method: 'GET',
            headers,
            signal: AbortSignal.timeout(this.timeoutMs),
          });
          if (!rRes.ok) return;
          const rData = (await rRes.json()) as { user_metadata?: Record<string, unknown> };
          const rMeta = rData?.user_metadata || {};
          const rBal = Math.round(((Number(rMeta.credits) || 0) + amount) * 100) / 100;
          await this.fetchImpl(`${this.opts.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              user_metadata: { ...rMeta, credits: rBal, updated_at: new Date().toISOString() },
            }),
            signal: AbortSignal.timeout(this.timeoutMs),
          });
          await this.insertRow('credit_transactions', {
            user_id: userId,
            amount_cfa: 0,
            credits_added: amount,
            balance_after: rBal,
            transaction_ref: `REFUND-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            payment_provider: 'STUDIO',
            status: 'SUCCESS',
            kind: 'refund',
            reason: `Remboursement : ${reason}`.slice(0, 120),
          }).catch(() => undefined);
        } catch {
          // ignore
        }
      };

      return { ok: true, newBalance, refund };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }
}
