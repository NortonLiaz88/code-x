/* eslint-disable react-hooks/exhaustive-deps */
import React, {useEffect, useState} from 'react';
import {WaveBar, WaveContainer} from './styles';

export interface WaveFormProps {
  samples: number[];
}

export const WaveForm: React.FC<WaveFormProps> = ({samples}) => {
  const [currentSamples, setCurrentSamples] = useState<number[]>([]);

  function linearInterpolate(before: number, after: number, atPoint: number) {
    return before + (after - before) * atPoint;
  }

  useEffect(() => {
    const increasedSamplingDb = increaseSampling(samples, 10);

    // Utilize a função com um fator de aumento de amostragem, por exemplo, 4

    const minDb = Math.min(...increasedSamplingDb);

    // Passo 2: Normalizar os valores de decibéis para serem positivos
    const normalizedDb = increasedSamplingDb?.map(db => db - minDb);

    // Passo 3: Determinar a altura máxima das barras (isso vai depender do seu UI)
    const maxHeight = 40; // Exemplo de altura máxima

    // Passo 4: Escalar os valores para o tamanho da visualização
    const scaledDb = normalizedDb?.map(
      db => (db / Math.max(...normalizedDb)) * maxHeight,
    );
    setCurrentSamples([...scaledDb]);
  }, [samples]);

  // Função para aumentar a amostragem
  function increaseSampling(data: string | any[], factor: number) {
    const interpolatedData = [];
    if (data?.length > 0) {
      for (let i = 0; i < data?.length - 1; i++) {
        interpolatedData?.push(data[i]);
        // Gerar 'factor - 1' novos pontos entre 'data[i]' e 'data[i + 1]'
        for (let j = 1; j < factor; j++) {
          const nextValueExists =
            data[i + 1] !== undefined ? data[i + 1] : data[i];
          const interpolatedPoint = linearInterpolate(
            data[i],
            nextValueExists ? data[i + 1] : data[i],
            j / factor,
          );
          interpolatedData.push(interpolatedPoint);
        }
      }
      // Adiciona o último ponto original
      interpolatedData?.push(data[data?.length - 1]);
    }

    return interpolatedData;
  }

  return (
    <WaveContainer>
      {currentSamples?.map((element, key) => {
        return <WaveBar key={key} barHeight={element} />;
      })}
    </WaveContainer>
  );
};
