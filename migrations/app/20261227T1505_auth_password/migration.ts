#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3038ddb973ab1a05e52829044922ca7db19a0ea4a45155e27da86d7c03ae8b18/contract';
import endContract from '../../snapshots/3038ddb973ab1a05e52829044922ca7db19a0ea4a45155e27da86d7c03ae8b18/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a188079c6034b80cbd77eb9dab875a4b8fa925e322fcb5387eba7d5b009ca104/contract';
import startContract from '../../snapshots/a188079c6034b80cbd77eb9dab875a4b8fa925e322fcb5387eba7d5b009ca104/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({ schema: 'public', table: 'User', column: 'googleId', to: 'password' }),
      this.dropConstraint({ schema: 'public', table: 'User', constraint: 'User_googleId_key' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
