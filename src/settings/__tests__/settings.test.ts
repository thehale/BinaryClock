// Copyright (c) 2026 BinaryClock Contributors
//
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {afterEach, beforeEach, describe, expect, jest, test} from '@jest/globals';
import {SettingsStore} from '../SettingsStore';
import {settings} from '../definitions';

jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('spacing setting', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test('defaults to 1 (100% spacing)', () => {
    expect(settings.spacing).toBeDefined();
    expect(settings.spacing.default).toBe(1);
  });

  test('validates spacing within [0, 1]', () => {
    expect(settings.spacing.validate(0)).toBe(true);
    expect(settings.spacing.validate(0.5)).toBe(true);
    expect(settings.spacing.validate(1)).toBe(true);
    expect(settings.spacing.validate(-0.01)).toBe(false);
    expect(settings.spacing.validate(1.01)).toBe(false);
    expect(settings.spacing.validate(Number.NaN)).toBe(false);
  });

  test('reads default value 1 when unset and persists updates', async () => {
    await expect(settings.spacing.read()).resolves.toBe(1);
    await AsyncStorage.setItem('spacing', '0.25');
    await expect(settings.spacing.read()).resolves.toBe(0.25);
  });

  test('SettingsStore updates and resets spacing', () => {
    const store = new SettingsStore(settings);
    expect(store.getSnapshot().spacing).toBe(1);

    store.update({spacing: 0});
    expect(store.getSnapshot().spacing).toBe(0);

    store.update({spacing: -1});
    expect(store.getSnapshot().spacing).toBe(0);

    store.reset();
    expect(store.getSnapshot().spacing).toBe(1);
  });
});
