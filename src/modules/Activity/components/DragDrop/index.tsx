/* eslint-disable react-native/no-inline-styles */
import React, {useEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {withSpring, withTiming} from 'react-native-reanimated';
import DuoDragDrop, {
  Word,
  Lines,
  Placeholder,
  DuoAnimatedStyleWorklet,
} from '@jamsch/react-native-duo-drag-drop';
import {colors} from './components/colors';
import {useActivity} from '../../hooks/use-activity.hook';

const customAnimatedStyle: DuoAnimatedStyleWorklet = (
  style,
  isGestureActive,
) => {
  'worklet';
  // Scale the word when the gesture is active
  const transform: object[] = style.transform;
  transform.push({
    scale: withTiming(isGestureActive ? 1.5 : 1, {duration: 20}),
  });
  style.opacity = withTiming(isGestureActive ? 0.8 : 1, {duration: 20});
  style.top = withTiming(isGestureActive ? -10 : 0, {duration: 20});

  // Apply a spring when the word moves to it's destination
  if (!isGestureActive) {
    style.transform[0].translateX = withSpring(style.transform[0].translateX);
    style.transform[1].translateY = withSpring(style.transform[1].translateY);
  }

  return style;
};
interface Props {
  // listeningCard: ListeningCardResponse;
  alternatives: string[];
  octoDragDropRef: any;
  gesturesDisabled: boolean;
  handleResponse?: (response: string) => void;
  handleResult?: (result: boolean) => void;
  correction?: boolean | null;
}

function sortArray(array: string[]) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export const DragDrop = ({
  alternatives,
  octoDragDropRef,
  gesturesDisabled,
  handleResponse,
  handleResult,
  correction,
}: Props) => {
  const {setCurrentResult, setResponse} = useActivity();

  const [rtl] = useState(false);
  const [, setLog] = useState<string[]>([]);
  const [gradeWords] = useState<boolean[]>([]);
  const [answeredWords, setAnsweredWords] = useState<string[]>([]);
  const [shouldUseCustomWorket] = useState(false);

  const [isPhrase, setIsPhrase] = useState(false);
  const [items, setItems] = useState<string[]>([]);

  const styles = StyleSheet.create({
    container: {
      marginTop: 0,
      backgroundColor: colors.white,
      borderColor: colors.grey,
      borderWidth: 2,
      borderRadius: 62,
      justifyContent: 'center',
      paddingHorizontal: 10,
    },
    text: {
      fontSize: 16,
      color: '#212121',
    },
  });

  useEffect(() => {
    setResponse('');
    if (handleResponse) {
      handleResponse('');
    }

    const sortedArray = sortArray(alternatives);
    setIsPhrase(false);
    setItems(sortedArray);
    console.log('ALTERNATIVES', sortedArray);
    // if (updateIsPhrase) {
    //   const updatedItems = listeningCard.phrase.split(' ');
    //   setTarget([...updatedItems]);
    //   sortArray(updatedItems);
    //   setIsPhrase(true);
    //   setItems(updatedItems);
    // } else {
    //   const updatedItems = listeningCard.phrase.split('');
    //   const sortedArray = sortArray(updatedItems);
    //   setIsPhrase(false);
    //   setItems(updatedItems);
    // }
    return () => {
      setResponse('');
      if (handleResponse) {
        handleResponse('');
      }
    };
    // Once per word bank: the parent passes a new handleResponse on every
    // render, and listing it would clear the answer each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (answeredWords?.length > 0) {
      setResponse(answeredWords.join(''));
      if (handleResponse) {
        handleResponse(answeredWords.join(''));
      }
    }
    if (answeredWords?.join('') === alternatives.join('')) {
      setCurrentResult(true);
      if (handleResult) {
        handleResult(true);
      }
    } else {
      setCurrentResult(false);
      if (handleResult) {
        handleResult(false);
      }
    }
    return () => {
      setResponse('');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPhrase, alternatives, answeredWords]);

  const borderColor = useMemo(() => {
    return correction === null || correction === undefined
      ? colors.grey
      : correction
      ? '#73c931'
      : '#e60202';
  }, [correction]);

  return (
    <View style={{marginTop: 24}}>
      <DuoDragDrop
        ref={octoDragDropRef}
        words={items}
        wordHeight={49}
        lineHeight={60}
        wordGap={4}
        gesturesDisabled={gesturesDisabled}
        rtl={rtl}
        wordBankOffsetY={10}
        wordBankAlignment="center"
        extraData={gradeWords}
        animatedStyleWorklet={
          shouldUseCustomWorket ? customAnimatedStyle : undefined
        }
        onDrop={ev => {
          const {destination, index, position} = ev;

          console.log('LOG', octoDragDropRef.current?.getOffsets());
          setLog(l => [
            ...l,
            `[onDrop] Dropped word '${items[index]}' on '${destination}' at position ${position}`,
          ]);
          setAnsweredWords(octoDragDropRef.current?.getAnsweredWords());
          // setAnsweredWords(items);
        }}
        renderWord={() => (
          <Word containerStyle={styles.container} textStyle={styles.text} />
        )}
        renderPlaceholder={({style}) => (
          <Placeholder
            style={[
              style,
              {
                backgroundColor: colors.transparent,
                borderRadius: 62,
              },
            ]}
          />
        )}
        renderLines={props => (
          <Lines
            {...props}
            containerStyle={{
              backgroundColor: 'transparent',
              borderWidth: 2,
              borderColor: borderColor,
              borderRadius: 24,
              paddingHorizontal: 8,
              paddingVertical: 8,
            }}
            lineStyle={{
              borderColor: 'transparent',
              paddingHorizontal: 8,
              opacity: 0,
            }}
          />
        )}
      />
    </View>
  );
};
