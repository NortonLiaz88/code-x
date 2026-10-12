/* eslint-disable react-hooks/rules-of-hooks */
import React, {
  Fragment,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  StyleSheet,
  LayoutRectangle,
  StyleProp,
  ViewStyle,
} from 'react-native';
import uuid from 'react-native-uuid';
import {useSharedValue, runOnUI} from 'react-native-reanimated';
import SortableWord from './SortableWord';
import {calculateLayout, Offset} from './Layout';
import Word from './Word';
import Placeholder from './Placeholder';
import Lines from './Lines';
import type {OctoAnimatedStyleWorklet, OnDropFunction} from './types';
import WordContext from './WordContext';

export interface OctoDropProps {
  words: string[];
  target: string[];
  extraData?: any;
  wordHeight?: number;
  wordGap?: number;
  lineHeight?: number;
  wordBankOffsetY?: number;
  rtl?: boolean;
  gesturesDisabled?: boolean;
  wordBankAlignment?: 'center' | 'left' | 'right';
  renderWord?: (word: string, index: number) => React.JSX.Element;
  renderLines?: (props: {
    numLines: number;
    containerHeight: number;
    lineHeight: number;
  }) => React.JSX.Element;
  renderPlaceholder?:
    | ((props: {
        style: {
          position: 'absolute';
          height: number;
          top: number;
          left: number;
          width: number;
        };
      }) => React.JSX.Element)
    | null;
  animatedStyleWorklet?: OctoAnimatedStyleWorklet;
  onReady?: (ready: boolean) => void;
  onDrop?: OnDropFunction;
}

export type OctoDragDropRef = {
  getWords(): {answered: string[]; bank: string[]};
  getAnsweredWords(): string[];
  getOffsets(): number[];
  setOffsets(newOffsets: number[]): void;
  reorderWords: () => void;
};

const OctoDragDrop = React.forwardRef<OctoDragDropRef, OctoDropProps>(
  (props, ref) => {
    const {
      words,
      target,
      extraData,
      renderWord,
      renderLines,
      renderPlaceholder,
      rtl,
      gesturesDisabled,
      wordBankAlignment = 'center',
      wordGap = 4,
      wordBankOffsetY = 20,
      wordHeight = 45,
      animatedStyleWorklet,
      onReady,
      onDrop,
    } = props;
    const lineHeight = props.lineHeight || wordHeight * 1.2;
    const lineGap = lineHeight - wordHeight;
    const [layout, setLayout] = useState<{
      numLines: number;
      wordStyles: StyleProp<ViewStyle>[];
    } | null>(null);
    const [containerWidth, setContainerWidth] = useState(0);

    const wordElements = useMemo(() => {
      return words.map((word, index) => (
        <WordContext.Provider
          key={`${word}-${index}-${uuid.v4()}`}
          value={{wordHeight, wordGap, text: word}}>
          {renderWord?.(word, index) || <Word />}
        </WordContext.Provider>
      ));
    }, [words, wordHeight, wordGap, renderWord]);

    const offsets = words.map(() => ({
      order: useSharedValue(0),
      width: useSharedValue(0),
      height: useSharedValue(0),
      x: useSharedValue(0),
      y: useSharedValue(0),
      originalX: useSharedValue(0),
      originalY: useSharedValue(0),
    }));

    useImperativeHandle(ref, () => ({
      getWords: () => {
        const answeredWords = [];
        const bankWords = [];
        for (let i = 0; i < offsets.length; i++) {
          const offset = offsets[i];
          const word = words[i];
          if (offset.order.value !== -1) {
            answeredWords.push({word, order: offset.order.value});
          } else {
            bankWords.push({word, order: offset.order.value});
          }
        }
        return {
          answered: answeredWords
            .sort((a, b) => a.order - b.order)
            .map(w => w.word),
          bank: bankWords.sort((a, b) => a.order - b.order).map(w => w.word),
        };
      },
      getAnsweredWords: () => {
        const answeredWords = [];
        for (let i = 0; i < offsets.length; i++) {
          const offset = offsets[i];
          if (offset.order.value !== -1) {
            const word = words[i];
            answeredWords.push({word, order: offset.order.value});
          }
        }
        return answeredWords.sort((a, b) => a.order - b.order).map(w => w.word);
      },
      getOffsets() {
        return offsets.map(o => o.order.value);
      },
      setOffsets(newOffsets: number[]) {
        runOnUI(() => {
          for (let i = 0; i < newOffsets.length; i++) {
            offsets[i].order.value = newOffsets[i];
          }
          calculateLayout(
            offsets,
            containerWidth,
            wordHeight,
            wordGap,
            lineGap,
            rtl,
          );
        })();
      },
      reorderWords: () => {
        // Step 1: Create a mapping of target words and their desired order
        const targetMap = new Map(target.map((word, index) => [word, index]));

        // Step 2: Identify words in the bank that should be in answered
        const wordsInBank: string[] = [];
        const wordsInAnswered: string[] = [];
        offsets.forEach((offset, index) => {
          const word = words[index];
          if (offset.order.value === -1) {
            wordsInBank.push(word);
          } else {
            wordsInAnswered.push(word);
          }
        });

        // Step 3: Fill missing words from the bank to answeredWords
        const completeAnsweredWords = [...wordsInAnswered];
        target.forEach(word => {
          if (
            !completeAnsweredWords.includes(word) &&
            wordsInBank.includes(word)
          ) {
            completeAnsweredWords.push(word);
          }
        });

        // Step 4: Create an array with the new orders for each word
        const newOrders = words.map(word => targetMap.get(word) ?? -1);

        // Step 5: Update the order of each word in offsets based on the new orders
        runOnUI(() => {
          for (let i = 0; i < offsets.length; i++) {
            offsets[i].order.value = newOrders[i];
          }

          calculateLayout(
            offsets,
            containerWidth,
            wordHeight,
            wordGap,
            lineGap,
            rtl,
          );
        })();
      },
    }));

    const initialized = layout && containerWidth > 0;

    useEffect(() => {
      if (initialized) {
        calculateLayout(
          offsets,
          containerWidth,
          wordHeight,
          wordGap,
          lineGap,
          rtl,
        );
      }
    }, [
      rtl,
      initialized,
      offsets,
      containerWidth,
      wordHeight,
      wordGap,
      lineGap,
    ]);

    useEffect(() => {
      onReady?.(!!initialized);
    }, [initialized, onReady]);

    useEffect(() => {
      setLayout(null);
    }, [wordBankOffsetY, wordBankAlignment, wordGap, wordHeight]);

    if (!initialized) {
      return (
        <ComputeWordLayout
          offsets={offsets}
          onContainerWidth={setContainerWidth}
          onLayout={setLayout}
          wordHeight={wordHeight}
          lineHeight={lineHeight}
          wordBankAlignment={wordBankAlignment}
          wordBankOffsetY={wordBankOffsetY}
          wordGap={wordGap}>
          {wordElements}
        </ComputeWordLayout>
      );
    }

    const {numLines, wordStyles} = layout;
    const idealNumLines = numLines < 3 ? numLines + 1 : numLines;
    const linesContainerHeight = idealNumLines * lineHeight || lineHeight;
    const wordBankHeight =
      numLines * (wordHeight + wordGap * 2) + wordBankOffsetY * 2;

    const PlaceholderComponent = renderPlaceholder || Placeholder;
    const LinesComponent = renderLines || Lines;

    return (
      <View style={styles.container}>
        <LinesComponent
          numLines={idealNumLines}
          containerHeight={linesContainerHeight}
          lineHeight={lineHeight}
        />
        <View
          style={{
            minHeight: wordBankHeight,
            marginTop: 62,
          }}
        />
        {wordElements.map((child, index) => (
          <Fragment key={`${words[index]}-f-${index}-${uuid.v4()}`}>
            {renderPlaceholder === null ? null : (
              <PlaceholderComponent style={wordStyles[index] as any} />
            )}
            <SortableWord
              offsets={offsets}
              index={index}
              rtl={Boolean(rtl)}
              containerWidth={containerWidth}
              gesturesDisabled={Boolean(gesturesDisabled)}
              linesHeight={linesContainerHeight}
              lineGap={lineGap}
              wordHeight={wordHeight}
              wordGap={wordGap}
              wordBankOffsetY={wordBankOffsetY}
              animatedStyleWorklet={animatedStyleWorklet}
              onDrop={onDrop}>
              {child}
            </SortableWord>
          </Fragment>
        ))}
      </View>
    );
  },
);

interface ComputeWordLayoutProps {
  children: React.JSX.Element[];
  offsets: Offset[];
  onLayout(params: {
    numLines: number;
    wordStyles: StyleProp<ViewStyle>[];
  }): void;
  onContainerWidth(width: number): void;
  wordBankAlignment: 'center' | 'left' | 'right';
  wordBankOffsetY: number;
  wordHeight: number;
  lineHeight: number;
  wordGap: number;
}

function ComputeWordLayout({
  wordGap,
  children,
  offsets,
  onLayout,
  onContainerWidth,
  wordHeight,
  lineHeight,
  wordBankAlignment,
  wordBankOffsetY,
}: ComputeWordLayoutProps) {
  const calculatedOffsets = useRef<LayoutRectangle[]>([]);
  const offsetStyles = useRef<StyleProp<ViewStyle>[]>([]);

  return (
    <View
      style={[styles.computeWordLayoutContainer, styles[wordBankAlignment]]}
      onLayout={e => {
        onContainerWidth(e.nativeEvent.layout.width);
      }}>
      {children.map((child, index) => {
        return (
          <View
            key={`compute.${index}`}
            onLayout={e => {
              const {x, y, width, height} = e.nativeEvent.layout;
              calculatedOffsets.current[index] = {width, height, x, y};

              if (
                Object.keys(calculatedOffsets.current).length ===
                children.length
              ) {
                const numLines = new Set();
                for (const index in calculatedOffsets.current) {
                  const {y} = calculatedOffsets.current[index];
                  numLines.add(y);
                }
                const numLinesSize =
                  numLines.size < 3 ? numLines.size + 1 : numLines.size;
                const linesHeight = numLinesSize * lineHeight;
                for (const index in calculatedOffsets.current) {
                  const {x, y, width} = calculatedOffsets.current[index];
                  const offset = offsets[index];
                  offset.order.value = -1;
                  offset.width.value = width;
                  offset.originalX.value = x;
                  offset.originalY.value = y + linesHeight + wordBankOffsetY;

                  offsetStyles.current[index] = {
                    position: 'absolute',
                    height: wordHeight,
                    top: y + linesHeight + wordBankOffsetY * 2,
                    left: x + wordGap,
                    width: width - wordGap * 2,
                  };
                }
                onLayout({
                  numLines: numLines.size,
                  wordStyles: offsetStyles.current,
                });
              }
            }}>
            {child}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: 36,
  },
  computeWordLayoutContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    opacity: 0,
  },
  center: {
    justifyContent: 'center',
  },
  right: {
    justifyContent: 'flex-end',
  },
  left: {
    justifyContent: 'flex-start',
  },
});

const OctoDragDropInstance = React.forwardRef<OctoDragDropRef, OctoDropProps>(
  (props, ref) => {
    const wordsKey = JSON.stringify(props.words);
    return <OctoDragDrop ref={ref} {...props} key={wordsKey} />;
  },
);

export default OctoDragDropInstance;
