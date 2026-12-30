// Copyright (c) 2026 BinaryClock Contributors
//
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import React, {act} from 'react';
import TestRenderer, {ReactTestInstance} from 'react-test-renderer';
import {StyleSheet, View} from 'react-native';
import {afterEach, describe, expect, jest, test} from '@jest/globals';

import AutoOrientingClock from '../AutoOrientingClock';
import BinaryClock from '../BinaryClock';
import BinaryDigit from '../BinaryDigit';
import BinaryDot from '../BinaryDot';
import SettingsScrollView from '../settings/SettingsScrollView';
import {asBinaryDigit} from '../../utils/binaryTime';
import Orientation from '../../utils/orientation';

jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@react-native-community/slider', () => {
  const ReactLib = require('react');
  const {View: MockView} = require('react-native');
  return function MockSlider(props: Record<string, unknown>) {
    return ReactLib.createElement(MockView, {
      testID: 'mock-slider',
      ...props,
    });
  };
});

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function getDotMargin(dotView: ReactTestInstance): unknown {
  const flattened = StyleSheet.flatten(dotView.props.style);
  return flattened?.margin;
}

describe('BinaryDot spacing', () => {
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test('BinaryDot defaults to 15% margin and scales margin with spacing', () => {
    const bit = {active: true, value: 1, visible: true};

    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<BinaryDot bit={bit} />);
    });
    expect(getDotMargin(tree.root.findByType(View))).toBe('15%');

    act(() => {
      tree.update(<BinaryDot bit={bit} spacing={0.5} />);
    });
    expect(getDotMargin(tree.root.findByType(View))).toBe('7.5%');

    act(() => {
      tree.update(<BinaryDot bit={bit} spacing={0} />);
    });
    expect(getDotMargin(tree.root.findByType(View))).toBe('0%');

    act(() => {
      tree.unmount();
    });
  });

  test('BinaryDigit passes spacing to all dots for 4-bit and 6-bit digits', () => {
    const fourDigit = asBinaryDigit(9, {maxValue: 9, maxVisibleValue: 9});
    const sixDigit = asBinaryDigit(59, {maxValue: 59, maxVisibleValue: 59});

    let fourTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      fourTree = TestRenderer.create(
        <BinaryDigit digit={fourDigit} spacing={0.2} />,
      );
    });
    const fourDots = fourTree.root.findAllByType(BinaryDot);
    expect(fourDots).toHaveLength(4);
    for (const dot of fourDots) {
      expect(getDotMargin(dot.findByType(View))).toBe('3%');
    }

    let sixTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      sixTree = TestRenderer.create(
        <BinaryDigit digit={sixDigit} spacing={0} />,
      );
    });
    const sixDots = sixTree.root.findAllByType(BinaryDot);
    expect(sixDots).toHaveLength(6);
    for (const dot of sixDots) {
      expect(getDotMargin(dot.findByType(View))).toBe('0%');
    }

    act(() => {
      fourTree.unmount();
      sixTree.unmount();
    });
  });

  test('BinaryClock passes spacing to all dots in landscape and portrait', () => {
    jest.useFakeTimers();

    let landscapeTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      landscapeTree = TestRenderer.create(
        <BinaryClock orientation={Orientation.Landscape} spacing={0} />,
      );
    });
    const landscapeDots = landscapeTree.root.findAllByType(BinaryDot);
    expect(landscapeDots.length).toBeGreaterThan(0);
    for (const dot of landscapeDots) {
      expect(getDotMargin(dot.findByType(View))).toBe('0%');
    }

    let portraitTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      portraitTree = TestRenderer.create(
        <BinaryClock orientation={Orientation.Portrait} spacing={0.4} />,
      );
    });
    const portraitDots = portraitTree.root.findAllByType(BinaryDot);
    expect(portraitDots.length).toBeGreaterThan(0);
    for (const dot of portraitDots) {
      expect(getDotMargin(dot.findByType(View))).toBe('6%');
    }

    act(() => {
      landscapeTree.unmount();
      portraitTree.unmount();
    });
  });

  test('SettingsScrollView exposes Spacing slider that updates and resets', () => {
    jest.useFakeTimers();

    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<SettingsScrollView />);
    });

    const getSettingRanges = () =>
      tree.root.findAll(
        node =>
          typeof node.type === 'function' &&
          (node.type as {name?: string}).name === 'SettingRange',
      );

    const spacingSetting = getSettingRanges().find(
      node => node.props.title === 'Spacing',
    );
    expect(spacingSetting).toBeDefined();
    expect(spacingSetting!.props.caption).toBe('100%');
    expect(spacingSetting!.props.initialValue).toBe(1);

    act(() => {
      spacingSetting!.props.onValueChange(0.25);
    });

    const updatedSpacingSetting = getSettingRanges().find(
      node => node.props.title === 'Spacing',
    );
    expect(updatedSpacingSetting!.props.caption).toBe('25%');
    expect(updatedSpacingSetting!.props.initialValue).toBe(0.25);

    const resetButton = tree.root.find(
      node => node.props.title === 'Reset' && typeof node.props.onPress === 'function',
    );
    act(() => {
      resetButton.props.onPress();
    });

    const resetSpacingSetting = getSettingRanges().find(
      node => node.props.title === 'Spacing',
    );
    expect(resetSpacingSetting!.props.caption).toBe('100%');
    expect(resetSpacingSetting!.props.initialValue).toBe(1);

    act(() => {
      tree.unmount();
    });
  });

  test('AutoOrientingClock forwards spacing from settings to BinaryClock', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(1000));

    let settingsTree!: TestRenderer.ReactTestRenderer;
    let clockTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      settingsTree = TestRenderer.create(<SettingsScrollView />);
      clockTree = TestRenderer.create(
        <AutoOrientingClock lastAspectUpdate={new Date(0)} />,
      );
    });

    const rootView = clockTree.root.findByType(View);
    act(() => {
      jest.setSystemTime(new Date(2000));
      rootView.props.onLayout({nativeEvent: {layout: {width: 800, height: 400}}});
    });

    const spacingSetting = settingsTree.root
      .findAll(
        node =>
          typeof node.type === 'function' &&
          (node.type as {name?: string}).name === 'SettingRange',
      )
      .find(node => node.props.title === 'Spacing');

    act(() => {
      spacingSetting!.props.onValueChange(0);
    });

    const dots = clockTree.root.findAllByType(BinaryDot);
    expect(dots.length).toBeGreaterThan(0);
    for (const dot of dots) {
      expect(getDotMargin(dot.findByType(View))).toBe('0%');
    }

    const resetButton = settingsTree.root.find(
      node => node.props.title === 'Reset' && typeof node.props.onPress === 'function',
    );
    act(() => {
      resetButton.props.onPress();
    });

    for (const dot of clockTree.root.findAllByType(BinaryDot)) {
      expect(getDotMargin(dot.findByType(View))).toBe('15%');
    }

    act(() => {
      clockTree.unmount();
      settingsTree.unmount();
    });
  });
});
