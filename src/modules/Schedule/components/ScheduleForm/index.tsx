import React from 'react';
import SelectDropdown from 'react-native-select-dropdown';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Switch} from 'react-native-paper';
import {
  FormWrapper,
  InlineWrapper,
  InputWrapper,
  Section,
  SectionTitle,
} from './styles';
import DefaultInput from '../../../../components/DefaultInput';
import {View, Text} from 'react-native';
import {emojisWithIcons} from '../../../../components/DefaultSelect/utils/select-icons';
import {selectStyles} from '../../../../components/DefaultSelect/utils/select-styles';
import {colorPalette} from '../../../../components/DefaultSelect/utils/select-colors';
import {DefaultSegmentedButton} from '../../../../components/DefaultSegmentdButton';
import {scheduleGoals} from '../../utils/schedule-goal';
import {Checkbox} from 'react-native-paper';
import DayPicker from '../../../../components/DailyButtons';
import {heightPercentageToDP} from 'react-native-responsive-screen';
import {timeSlots} from '../../utils/schedule-slot';
import {Controller} from 'react-hook-form';
import {useProfile} from '../../../Profile/hooks/use-profile';

export default function ScheduleForm() {
  const [repeatEveryDay, setRepeatEveryDay] = React.useState(false);

  const {control, errors} = useProfile();

  return (
    <View style={{maxHeight: heightPercentageToDP(50)}}>
      <FormWrapper>
        <Section>
          <InputWrapper>
            <Controller
              control={control}
              name={'schedule.name'}
              rules={{required: true}}
              render={({field: props}) => (
                <DefaultInput
                  placeholder="Nome da sua atividade cotidiana"
                  value={props.value}
                  onChangeText={e => {
                    props.onChange(e);
                  }}
                  isError={!!errors?.email?.message}
                />
              )}
            />
          </InputWrapper>
          <InlineWrapper>
            <Controller
              control={control}
              name={'schedule.icon'}
              rules={{required: true}}
              render={({field: props}) => (
                <SelectDropdown
                  data={emojisWithIcons}
                  onSelect={(selectedItem, index) => {
                    props.onChange(emojisWithIcons[index].title);
                  }}
                  renderButton={(selectedItem, isOpened) => {
                    return (
                      <View style={selectStyles.dropdownButtonStyle}>
                        {selectedItem && (
                          <Icon
                            name={selectedItem.icon}
                            style={selectStyles.dropdownButtonIconStyle}
                          />
                        )}
                        <Text style={selectStyles.dropdownButtonTxtStyle}>
                          {(selectedItem && selectedItem.title) || 'Icone'}
                        </Text>
                        <Icon
                          name={isOpened ? 'chevron-up' : 'chevron-down'}
                          style={selectStyles.dropdownButtonArrowStyle}
                        />
                      </View>
                    );
                  }}
                  renderItem={(item, index, isSelected) => {
                    return (
                      <View
                        style={{
                          ...selectStyles.dropdownItemStyle,
                          ...(isSelected && {backgroundColor: '#D2D9DF'}),
                        }}>
                        <Icon
                          name={item.icon}
                          style={selectStyles.dropdownItemIconStyle}
                        />
                        <Text style={selectStyles.dropdownItemTxtStyle}>
                          {item.title}
                        </Text>
                      </View>
                    );
                  }}
                  showsVerticalScrollIndicator={false}
                  dropdownStyle={selectStyles.dropdownMenuStyle}
                />
              )}
            />
            <Controller
              control={control}
              name={'schedule.color'}
              rules={{required: true}}
              render={({field: props}) => (
                <SelectDropdown
                  data={colorPalette}
                  onSelect={(selectedItem, index) => {
                    props.onChange(colorPalette[index].color);
                  }}
                  renderButton={(selectedItem, isOpened) => {
                    return (
                      <View style={selectStyles.dropdownButtonStyle}>
                        {selectedItem && (
                          <View
                            style={[
                              selectStyles.dropdownItemColorStyle,
                              {backgroundColor: selectedItem.color},
                            ]}
                          />
                        )}
                        <Text style={selectStyles.dropdownButtonTxtStyle}>
                          {(selectedItem && selectedItem.title) || 'Cor'}
                        </Text>
                        <Icon
                          name={isOpened ? 'chevron-up' : 'chevron-down'}
                          style={selectStyles.dropdownButtonArrowStyle}
                        />
                      </View>
                    );
                  }}
                  renderItem={(item, index, isSelected) => {
                    return (
                      <View
                        style={{
                          ...selectStyles.dropdownItemStyle,
                          ...(isSelected && {backgroundColor: '#D2D9DF'}),
                        }}>
                        <View
                          style={[
                            selectStyles.dropdownItemColorStyle,
                            {backgroundColor: item.color},
                          ]}
                        />
                        <Text style={selectStyles.dropdownItemTxtStyle}>
                          {item.title}
                        </Text>
                      </View>
                    );
                  }}
                  showsVerticalScrollIndicator={false}
                  dropdownStyle={selectStyles.dropdownMenuStyle}
                />
              )}
            />
          </InlineWrapper>
        </Section>
        <Section>
          <SectionTitle>Definição de metas 🎯</SectionTitle>
          <Controller
            control={control}
            name={'schedule.goalCount'}
            rules={{required: true}}
            render={({field: props}) => (
              <InputWrapper>
                <DefaultInput
                  placeholder="0 vezes"
                  isError={!!errors.schedule?.goalCount}
                  value={props.value}
                  onChangeText={e => {
                    props.onChange(e);
                  }}
                />
              </InputWrapper>
            )}
          />

          <Controller
            control={control}
            name={'schedule.goalFrequency'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultSegmentedButton
                buttons={scheduleGoals}
                onValueChange={e => props.onChange(e)}
                value={props.value?.toString()}
              />
            )}
          />

          <InlineWrapper>
            <SectionTitle>Repetir todos os dias</SectionTitle>
            <Checkbox
              status={repeatEveryDay ? 'checked' : 'unchecked'}
              onPress={() => {
                setRepeatEveryDay(oldValue => !oldValue);
              }}
            />
          </InlineWrapper>
          <DayPicker selectAllDays={repeatEveryDay} />
        </Section>
        <Section>
          <SectionTitle>Melhor momento de estudo</SectionTitle>
          <Controller
            control={control}
            name={'schedule.timeSlot'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultSegmentedButton
                buttons={timeSlots}
                onValueChange={e => props.onChange(e)}
                value={props?.value?.toString()}
              />
            )}
          />

          <InlineWrapper>
            <SectionTitle>Receber lembretes</SectionTitle>
            <Controller
              control={control}
              name={'schedule.remind'}
              rules={{required: true}}
              render={({field: props}) => (
                <Switch value={props.value} onValueChange={props.onChange} />
              )}
            />
          </InlineWrapper>
        </Section>
      </FormWrapper>
    </View>
  );
}
