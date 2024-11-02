import React from 'react';
import {UserActivityResponseDto} from '../../../models/user-activity';
import ModalActivity from '../components/ModalActivity';

export interface ModalControlProps {
  props: UserActivityResponseDto;
  open: boolean;
  onPress: () => void;
  retry?: () => void;
}

export const renderActivityModal = ({
  props,
  open,
  onPress,
  retry,
}: ModalControlProps) => {
  if (props.correct) {
    return (
      <ModalActivity
        confirmText="Continuar"
        onConfirm={() => onPress()}
        open={open}
        title="Correto!"
        type="success"
      />
    );
  } else {
    return (
      <ModalActivity
        confirmText="Continuar"
        onConfirm={() => onPress()}
        open={open}
        title="Incorreto!"
        type="error"
        subtitle={`Resposta correta: ${props.correctAnswer}`}
        cancelText="Tentar novamente"
        onCancel={retry}
      />
    );
  }
};
