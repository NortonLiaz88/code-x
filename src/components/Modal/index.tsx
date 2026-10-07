/* eslint-disable react-native/no-inline-styles */
import React, {ReactNode} from 'react';
import {Modal, TouchableWithoutFeedback} from 'react-native';
import {Backdrop, ContentWrapper, HalfModal} from './styles';

interface LayoutModalProps {
  open: boolean;
  onClose: (e?: any) => void;
  children: ReactNode;
  status?: 'success' | 'error' | 'error-app';
}
const LayoutModal: React.FC<LayoutModalProps> = ({
  onClose,
  open,
  children,
  status,
}) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={open}
      onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Backdrop />
      </TouchableWithoutFeedback>
      <HalfModal>
        <ContentWrapper
          style={
            status && {
              backgroundColor: status === 'success' ? '#12D18E' : '#F75555',
            }
          }>
          {children}
        </ContentWrapper>
      </HalfModal>
    </Modal>
  );
};

export default LayoutModal;
