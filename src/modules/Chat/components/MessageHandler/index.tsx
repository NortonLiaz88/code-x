import React from 'react';
import {View} from 'react-native';
import * as Animatable from 'react-native-animatable';
import {CustomMessage, MessageType} from '../../../../models/message';
import {TextMessageComponent} from '../TextMessage';
import {AudioMessageComponent} from '../AudioMessage';
import {RolePlayMessageComponent} from '../RolePlayMessage';
import LoadingBotResponse from '../LoadinBotResponse';

interface Props {
  item: CustomMessage;
}

export const MessageHandler: React.FC<Props> = ({item}) => {
  return (
    <View>
      {(() => {
        switch (item.type) {
          case MessageType.Text:
            return (
              <Animatable.View animation="fadeInUp" duration={250}>
                <TextMessageComponent
                  item={item}
                  key={item.id}
                  currentUser={'4c2307ba-3d40-442f-b1ff-b271f63904ca'}
                />
              </Animatable.View>
            );
          case MessageType.CustomText:
            return (
              <RolePlayMessageComponent
                customText={item.customText!}
                backgroundColor={item.backgroundColor!}
                borderColor={item.borderColor!}
                textColor={item.textColor!}
                icon={item.icon!}
                item={item}
                key={item.id}
                currentUser={'4c2307ba-3d40-442f-b1ff-b271f63904ca'}
                customColor={''}
              />
            );
          case MessageType.Audio:
            return (
              <AudioMessageComponent
                item={item}
                key={item.id}
                currentUser={'4c2307ba-3d40-442f-b1ff-b271f63904ca'}
              />
            );
          case MessageType.Loading:
            return (
              <LoadingBotResponse
                item={item}
                currentUser={'4c2307ba-3d40-442f-b1ff-b271f63904ca'}
                key={item.id}
              />
            );
          default:
            return (
              <TextMessageComponent
                item={item}
                key={item.id}
                currentUser={'4c2307ba-3d40-442f-b1ff-b271f63904ca'}
              />
            );
        }
      })()}
    </View>
  );
};
