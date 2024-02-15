import React from 'react';
import {TextProps, View} from 'react-native';
import {ComplementEmphasisWrapper, EmphasisWrapper} from './styles';

// import { Container } from './styles';

interface EmphasisTextProps extends TextProps {
  children: React.ReactNode;
  complement?: string;
}

const EmphasisText: React.FC<EmphasisTextProps> = ({
  complement,
  children,
  ...rest
}) => {
  return (
    <View>
      <EmphasisWrapper {...rest}>
        {children}
        {complement && (
          <ComplementEmphasisWrapper> {complement}</ComplementEmphasisWrapper>
        )}
      </EmphasisWrapper>
    </View>
  );
};

export default EmphasisText;
