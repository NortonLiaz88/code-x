import React, {useEffect, useMemo} from 'react';
import {FlatList, StyleSheet, Dimensions} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import CheckButton, {LockButton, TodoButton} from '../Activity';
import {Activity} from '../../../../models/course';
import {ActivityType} from '../../../../enums';
import {useNavigation} from '@react-navigation/native';
import {AppTabNavigationProp} from '../../../../routes/app.tab.routes';

export interface CurvedListProps {
  activities: Activity[];
}

export interface ItemProps {
  item: Activity;
  index: number;
}

// Defina o tipo de parâmetros das suas rotas
type RootStackParamList = {
  CodeCompletionExercise: {activity: Activity};
  MultipleChoiceExercise: {activity: Activity};
  CodeOrderingExercise: {activity: Activity};
};

const {width} = Dimensions.get('window');
const itemWidth = width * 0.6;

// Configurações para controle de limites
const maxOffset = width * 0.15; // Limite para a esquerda e direita
const increment = maxOffset / 5; // Incremento progressivo de deslocamento

const ZigZagItem: React.FC<ItemProps> = ({item, index}) => {
  const navigation = useNavigation<any>();

  // Define o deslocamento inicial em X com base no índice para criar um zigzag simétrico
  const offsetX = useSharedValue(
    (index % 10 < 5 ? 1 : -1) * increment * (index % 5),
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming(offsetX.value, {
          duration: 600,
          easing: Easing.out(Easing.exp),
        }),
      },
    ],
  }));

  useEffect(() => {
    offsetX.value = offsetX.value; // Manter o valor inicial como destino da animação
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // No seu arquivo onde está a função handleExercise
  const handleExercise = (activity: Activity) => {
    if (activity.type === ActivityType.code_completion_exercise) {
      navigation.navigate('CodeCompletionExercise', {activity});
    } else if (activity.type === ActivityType.multiple_choice) {
      navigation.navigate('MultipleChoiceExercise', {activity});
    } else {
      navigation.navigate('CodeOrderingExercise', {activity});
    }
  };
  const renderNode = useMemo(() => {
    if (item.finished) {
      return <CheckButton onPress={() => handleExercise(item)} />;
    } else if (item.enabled) {
      return <TodoButton onPress={() => handleExercise(item)} />;
    } else {
      return <LockButton />;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.enabled, item.finished]);

  return (
    <Animated.View style={[styles.itemContainer, animatedStyle]}>
      {renderNode}
    </Animated.View>
  );
};

const ZigZagList: React.FC<CurvedListProps> = ({activities}) => {
  const renderItem = ({item, index}: {item: Activity; index: number}) => (
    <ZigZagItem item={item} index={index} />
  );

  return (
    <FlatList
      data={activities}
      renderItem={renderItem}
      keyExtractor={item => item.id.toString()}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  listContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  itemContainer: {
    width: itemWidth,
    borderRadius: 10,
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    color: 'white',
    fontSize: 18,
  },
});

export default ZigZagList;
