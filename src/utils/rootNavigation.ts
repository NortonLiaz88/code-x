import {
  CommonActions,
  createNavigationContainerRef,
  NavigationState,
  StackActions,
} from '@react-navigation/native';
import type {PartialState} from '@react-navigation/routers';

export const navigationRef = createNavigationContainerRef();

export function push(name: string, params?: object) {
  navigationRef.current?.dispatch(StackActions.push(name, params));
}

export function pop() {
  navigationRef.current?.dispatch(StackActions.pop());
}

export function reset(state: PartialState<NavigationState> | NavigationState) {
  navigationRef.current?.dispatch(CommonActions.reset(state));
}

export function canGoBack() {
  return true;
}

export function getState() {
  return navigationRef.current?.getState();
}
