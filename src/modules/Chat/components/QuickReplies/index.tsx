import React from 'react';
import {Chip, ChipText, QuickRepliesWrapper} from './styles';

interface Props {
  replies: string[];
  onSelect: (reply: string) => void;
}

export const QuickReplies: React.FC<Props> = ({replies, onSelect}) => {
  if (replies.length === 0) {
    return null;
  }

  return (
    <QuickRepliesWrapper accessibilityRole="menu">
      {replies.map(reply => (
        <Chip
          key={reply}
          accessibilityRole="button"
          accessibilityLabel={reply}
          onPress={() => onSelect(reply)}>
          <ChipText>{reply}</ChipText>
        </Chip>
      ))}
    </QuickRepliesWrapper>
  );
};
