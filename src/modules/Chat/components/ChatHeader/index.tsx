import React from 'react';
import {Image, StyleSheet, TouchableOpacity} from 'react-native';
import {Clock, MessageAdd} from 'iconsax-react-native';

import {
  AvatarWrapper,
  HeaderActions,
  HeaderSubtitle,
  HeaderText,
  HeaderTitle,
  HeaderWrapper,
} from '../../../../screens/Chat/styles';
import {t} from '../../../../i18n';

interface Props {
  topic: string;
  subtitle: string;
  newDisabled: boolean;
  onHistory: () => void;
  onNewConversation: () => void;
}

/**
 * The chat's green header. Memoized: typing, streamed sentences and new
 * messages render the chat again, but the header only when its own props
 * change. The handlers must be stable.
 */
export const ChatHeader = React.memo(
  ({topic, subtitle, newDisabled, onHistory, onNewConversation}: Props) => (
    <HeaderWrapper>
      <AvatarWrapper>
        <Image
          style={styles.avatar}
          source={require('../../../../assets/images/chat/avatar.png')}
        />
      </AvatarWrapper>
      <HeaderText>
        <HeaderTitle numberOfLines={1}>{topic || t('chat.title')}</HeaderTitle>
        {!!subtitle && (
          <HeaderSubtitle numberOfLines={1}>{subtitle}</HeaderSubtitle>
        )}
      </HeaderText>
      <HeaderActions>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('chat.history')}
          onPress={onHistory}>
          <Clock color="#fff" size={28} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('chat.newConversation')}
          disabled={newDisabled}
          onPress={onNewConversation}>
          <MessageAdd color="#fff" size={28} />
        </TouchableOpacity>
      </HeaderActions>
    </HeaderWrapper>
  ),
);

const styles = StyleSheet.create({
  avatar: {flex: 1, resizeMode: 'center', borderRadius: 32},
});
