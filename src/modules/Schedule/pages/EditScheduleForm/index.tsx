import React, {useEffect, useMemo} from 'react';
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
import {PageWrapper} from '../../../../components/Common/styles';
import {useScheduleProvider} from '../../hooks/use-schedule';
import {ScheduleHeader} from '../../components/Header';
import DefaultButton from '../../../../components/DefaultButton';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ScheduleStackParamList} from '../../../../routes/schedule.stack.routes';

export default function EditScheduleForm() {
  const [repeatEveryDay, setRepeatEveryDay] = React.useState(false);

  const {
    control,
    errors,
    selectedDays,
    sendingForm,
    isValid,
    schedule,
    loadSchedule,
    updateSchedule,
  } = useScheduleProvider();

  const {popTo} =
    useNavigation<NativeStackNavigationProp<ScheduleStackParamList>>();

  useEffect(() => {
    const init = async () => {
      await loadSchedule();
    };
    init();
  }, [loadSchedule]);

  const handleEditSchedule = async () => {
    await updateSchedule();
    popTo('ScheduleHome');
  };

  const defaultIndex = useMemo(() => {
    return emojisWithIcons.findIndex(item => item.title === schedule?.icon);
  }, [schedule]);

  const defaultColorIndex = useMemo(() => {
    return colorPalette.findIndex(item => item.color === schedule?.color);
  }, [schedule]);

  return (
    <PageWrapper>
      <View style={{height: heightPercentageToDP(2.4)}} />
      <ScheduleHeader title="Edição cronograma" />
      <FormWrapper>
        <Section>
          <InputWrapper>
            <Controller
              control={control}
              name={'name'}
              rules={{required: true}}
              render={({field: props}) => (
                <DefaultInput
                  placeholder="Nome da sua atividade cotidiana"
                  value={props.value}
                  onChangeText={e => {
                    props.onChange(e);
                  }}
                  isError={!!errors?.name?.message}
                />
              )}
            />
          </InputWrapper>
          <InlineWrapper>
            <Controller
              control={control}
              name={'icon'}
              rules={{required: true}}
              render={({field: props}) => (
                <SelectDropdown
                  defaultValueByIndex={defaultIndex}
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
              name={'color'}
              rules={{required: true}}
              render={({field: props}) => (
                <SelectDropdown
                  defaultValueByIndex={defaultColorIndex}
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
            name={'goalCount'}
            rules={{required: true}}
            render={({field: props}) => (
              <DefaultInput
                placeholder="Frequência de estudo"
                value={props?.value?.toString()}
                onChangeText={e => {
                  props.onChange(e);
                }}
                isError={!!errors?.goalCount?.message}
              />
            )}
          />

          <Controller
            control={control}
            name={'goalFrequency'}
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
          <Controller
            control={control}
            name={'days'}
            rules={{required: true}}
            render={({field: props}) => (
              <DayPicker
                previousDays={selectedDays ?? []}
                selectAllDays={repeatEveryDay}
                onDaysChange={days => {
                  props.onChange(days);
                }}
                // onDayChange={selectedDays => {
                //   control.setValue('days', selectedDays);
                // }
              />
            )}
          />
        </Section>
        <Section>
          <SectionTitle>Melhor momento de estudo</SectionTitle>
          <Controller
            control={control}
            name={'timeSlot'}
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
              name={'remind'}
              rules={{required: true}}
              render={({field: props}) => (
                <Switch value={props.value} onValueChange={props.onChange} />
              )}
            />
          </InlineWrapper>
        </Section>
      </FormWrapper>

      <DefaultButton
        type="PRIMARY"
        title="Enviar"
        loading={sendingForm}
        disabled={!isValid || sendingForm}
        onPress={() => handleEditSchedule()}
      />
    </PageWrapper>
  );
}
