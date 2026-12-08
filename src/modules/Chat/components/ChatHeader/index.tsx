import React from 'react';
import {Clock, MessageAdd} from 'iconsax-react-native';

import {AppHeader} from '../../../../components/AppHeader';
import Logi from '../../../../components/Logi';
import {t} from '../../../../i18n';

interface Props {
  topic: string;
  subtitle: string;
  newDisabled: boolean;
  onHistory: () => void;
  onNewConversation: () => void;
}

/**
 * The chat's header. Memoized: typing, streamed sentences and new
 * messages render the chat again, but the header only when its own props
 * change. The handlers must be stable.
 */
export const ChatHeader = React.memo(
  ({topic, subtitle, newDisabled, onHistory, onNewConversation}: Props) => (
    <AppHeader
      title={topic || t('chat.title')}
      subtitle={subtitle}
      // Decoration: the title already says who is talking.
      leading={<Logi size={36} />}
      actions={[
        {icon: Clock, label: t('chat.history'), onPress: onHistory},
        {
          icon: MessageAdd,
          label: t('chat.newConversation'),
          onPress: onNewConversation,
          disabled: newDisabled,
        },
      ]}
    />
  ),
);
