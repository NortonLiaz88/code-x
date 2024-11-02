/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {View} from 'react-native';
import ErrorImage from '../../../../assets/vectors/activity/error.svg';
import CorrectImage from '../../../../assets/vectors/activity/correct.svg';

import {SubTitle, Title, XpTitle, XpWrapper} from './styles';
import DefaultButton from '../../../../components/DefaultButton';
import LayoutModal from '../../../../components/Modal';

interface ModalActivityProps {
  open: boolean;
  title: string;
  type: 'success' | 'error' | 'error-app';
  confirmText: string;
  onConfirm: () => void;
  onCancel?: () => void | null;
  cancelText?: string;
  subtitle?: string;
}
const ModalActivity: React.FC<ModalActivityProps> = ({
  onConfirm,
  onCancel,
  type,
  open,
  title,
  confirmText,
  cancelText,
  subtitle,
}) => {
  return (
    <LayoutModal
      open={open}
      onClose={() => onConfirm && onConfirm()}
      status={type}>
      <View
        style={{
          alignItems: 'flex-start',
          justifyContent: 'flex-start',
          rowGap: 20,
        }}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
            width: '100%',
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
              gap: 8,
              padding: 4,
            }}>
            {(() => {
              switch (type) {
                case 'error':
                  return <ErrorImage />;
                case 'error-app':
                  return <ErrorImage />;
                default:
                  return <CorrectImage />;
              }
            })()}
            <Title numberOfLines={2}>{title}</Title>
          </View>
          <SubTitle />
          {type === 'success' && (
            <XpWrapper>
              <XpTitle>+ 2 XP</XpTitle>
            </XpWrapper>
          )}
        </View>
        {subtitle && <SubTitle>{subtitle}</SubTitle>}

        <View
          style={{
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
          }}>
          <DefaultButton
            style={{paddingVertical: 4}}
            title={confirmText}
            type={type === 'success' ? 'SECONDARY' : 'ERROR'}
            onPress={onConfirm}
            disabled={false}
          />
          {onCancel && (
            <DefaultButton
              style={{paddingVertical: 4}}
              title={cancelText || ''}
              type={'ERROR'}
              onPress={onCancel}
              disabled={false}
            />
          )}
        </View>
      </View>
    </LayoutModal>
  );
};

export default ModalActivity;
