import * as React from 'react';
import {ArrowRotateRight} from 'iconsax-react-native';

import {
  MessageWrapper,
  MessageBubbleWrapper,
  MessageText,
  ResendButton,
} from './styles';
import {Message, MessageStatus} from '../../../../models/message';
import {useChatProvider} from '../../hooks/useMessage';

interface TypewriterProps {
  text: string;
  delay: number;
}

const Typewriter: React.FC<TypewriterProps> = ({text, delay}) => {
  const [currentText, setCurrentText] = React.useState('');
  const [currentIndex, setCurrentIndex] = React.useState(0);

  React.useEffect(() => {
    if (currentIndex < text?.length) {
      const timeout = setTimeout(() => {
        setCurrentText(prevText => prevText + text[currentIndex]);
        setCurrentIndex(prevIndex => prevIndex + 1);
      }, delay);

      return () => clearTimeout(timeout);
    }
  }, [currentIndex, delay, text]);

  return <MessageText>{currentText}</MessageText>;
};

export default Typewriter;

export interface TextMessageProps {
  item: Message;
  currentUser: string;
}

export const TextMessageComponent: React.FC<TextMessageProps> = ({
  item,
  currentUser,
}: TextMessageProps) => {
  // const words = item?.text?.split(/'([^']+)'/g);

  const {resendMessage} = useChatProvider();
  const currentUserStatus = item.author.id === currentUser;

  return (
    <MessageWrapper isAuthor={currentUserStatus}>
      {item?.status === MessageStatus.Failed && (
        <ResendButton onPress={() => resendMessage(item)}>
          <ArrowRotateRight size="18" color="#fff" variant="Outline" />
        </ResendButton>
      )}

      <MessageBubbleWrapper isAuthor={currentUserStatus}>
        {currentUserStatus ? (
          <MessageText>{item.text}</MessageText>
        ) : (
          // <>
          //   {words.map((word, index) => {
          //     if (word.startsWith('`') && word.endsWith('`')) {
          //       return (
          //         <MessageText
          //           key={index}
          //           style={{fontFamily: 'Nunito-Bold', color: 'tomato'}}>
          //           {word.replace(/\*/g, '')}
          //         </MessageText>
          //       );
          //     } else {
          //       return <MessageText key={index}>{word}</MessageText>;
          //     }
          //   })}
          // </>
          // <MessageText>{item.text}</MessageText>
          // <Typewriter text={item.text} delay={20} />
          <MessageText>{item.text}</MessageText>
        )}
      </MessageBubbleWrapper>
    </MessageWrapper>
  );
};
