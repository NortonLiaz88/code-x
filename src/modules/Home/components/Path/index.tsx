import React, {useEffect} from 'react';
import {FlatList, StyleSheet, Dimensions} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import CheckButton, {LockButton, TodoButton} from '../Activity';

const {width} = Dimensions.get('window');
const itemWidth = width * 0.6;

// Configurações para controle de limites
const maxOffset = width * 0.15; // Limite para a esquerda e direita
const increment = maxOffset / 5; // Incremento progressivo de deslocamento

const data = Array.from({length: 20}, (_, index) => ({
  id: index.toString(),
  title: `Item ${index + 1}`,
}));

const ZigZagItem = ({item, index}) => {
  // Define o deslocamento inicial em X com base no índice para criar um zigzag simétrico
  const offsetX = useSharedValue(
    (index % 10 < 5 ? 1 : -1) * increment * (index % 5), // Alterna progressivamente entre esquerda e direita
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
  }, []);

  return (
    <Animated.View style={[styles.itemContainer, animatedStyle]}>
      {/* <CheckButton /> */}
      {/* <TodoButton /> */}
      <LockButton />
      {/* <Text style={styles.itemText}>{item.title}</Text> */}
    </Animated.View>
  );
};

const ZigZagList = () => {
  const renderItem = ({item, index}) => (
    <ZigZagItem item={item} index={index} />
  );

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  listContainer: {
    paddingVertical: 20,
    alignItems: 'center', // Centraliza a lista horizontalmente
  },
  itemContainer: {
    width: itemWidth,
    // padding: 20,
    borderRadius: 10,
    marginVertical: 10,
    // backgroundColor: '#4A90E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    color: 'white',
    fontSize: 18,
  },
});

export default ZigZagList;
