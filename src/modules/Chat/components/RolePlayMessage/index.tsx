import * as React from 'react';
import OctaviaLogo from '../../../../assets/vectors/octavia-logo.svg';

import {
  MessageWrapper,
  MessageLogoWrapper,
  MessageBubbleWrapper,
  MessageText,
} from './styles';
import {Message, MessageStatus} from '../../../../models/message';
import {ResendButton} from '../TextMessage/styles';
import {ArrowRotateRight} from 'iconsax-react-native';
import {useChatProvider} from '../../hooks/useMessage';

export interface TextMessageProps {
  item: Message;
  currentUser: string;
  backgroundColor: string;
  borderColor: string;
  customText: string;
  customColor: string;
  textColor: string;
  icon: string;
}

export const RolePlayMessageComponent: React.FC<TextMessageProps> = ({
  item,
  icon,
  backgroundColor,
  borderColor,
  customText,
  customColor,
  textColor,
  currentUser,
}: TextMessageProps) => {
  const {resendSubject} = useChatProvider();

  const currentUserStatus = item.author.id === currentUser;

  return (
    <MessageWrapper background={backgroundColor} isAuthor={currentUserStatus}>
      {!currentUserStatus && (
        <MessageLogoWrapper>
          <OctaviaLogo width={40} />
        </MessageLogoWrapper>
      )}

      {item?.status === MessageStatus.Failed && (
        <ResendButton onPress={() => resendSubject(item)}>
          <ArrowRotateRight size="18" color="#fff" variant="Outline" />
        </ResendButton>
      )}

      <MessageBubbleWrapper
        background={backgroundColor}
        borderColor={borderColor}
        textColor={textColor}
        isAuthor={currentUserStatus}>
        <MessageText textColor="">{icon}</MessageText>
        <MessageText textColor={textColor}> {customText} </MessageText>
        {!currentUserStatus && (
          <MessageText isAuthor={currentUserStatus} textColor="#fff">
            {item.text}
          </MessageText>
        )}
      </MessageBubbleWrapper>
    </MessageWrapper>
  );
};
