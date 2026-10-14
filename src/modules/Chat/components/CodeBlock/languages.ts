import React from 'react';
import {SvgProps} from 'react-native-svg';

import Bash from '../../../../assets/vectors/languages/bash.svg';
import C from '../../../../assets/vectors/languages/c.svg';
import CPlusPlus from '../../../../assets/vectors/languages/cplusplus.svg';
import CSharp from '../../../../assets/vectors/languages/csharp.svg';
import Css from '../../../../assets/vectors/languages/css.svg';
import Html from '../../../../assets/vectors/languages/html.svg';
import Java from '../../../../assets/vectors/languages/java.svg';
import JavaScript from '../../../../assets/vectors/languages/js.svg';
import Kotlin from '../../../../assets/vectors/languages/kotlin.svg';
import Php from '../../../../assets/vectors/languages/php.svg';
import Python from '../../../../assets/vectors/languages/python.svg';
import R from '../../../../assets/vectors/languages/r.svg';
import Ruby from '../../../../assets/vectors/languages/ruby.svg';
import Rust from '../../../../assets/vectors/languages/rust.svg';
import Swift from '../../../../assets/vectors/languages/swift.svg';
import TypeScript from '../../../../assets/vectors/languages/ts.svg';

export interface CodeLanguage {
  name: string;
  Icon?: React.FC<SvgProps>;
}

const LANGUAGES: Record<string, CodeLanguage> = {
  python: {name: 'Python', Icon: Python},
  javascript: {name: 'JavaScript', Icon: JavaScript},
  typescript: {name: 'TypeScript', Icon: TypeScript},
  java: {name: 'Java', Icon: Java},
  c: {name: 'C', Icon: C},
  cpp: {name: 'C++', Icon: CPlusPlus},
  csharp: {name: 'C#', Icon: CSharp},
  kotlin: {name: 'Kotlin', Icon: Kotlin},
  php: {name: 'PHP', Icon: Php},
  r: {name: 'R', Icon: R},
  ruby: {name: 'Ruby', Icon: Ruby},
  rust: {name: 'Rust', Icon: Rust},
  swift: {name: 'Swift', Icon: Swift},
  html: {name: 'HTML', Icon: Html},
  css: {name: 'CSS', Icon: Css},
  bash: {name: 'Bash', Icon: Bash},
};

// Other names the tutor writes after ``` for the same languages.
const ALIASES: Record<string, string> = {
  py: 'python',
  python3: 'python',
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  'c++': 'cpp',
  cs: 'csharp',
  'c#': 'csharp',
  kt: 'kotlin',
  rb: 'ruby',
  rs: 'rust',
  sh: 'bash',
  shell: 'bash',
};

/** The display name and logo for a code fence's language tag. */
export function codeLanguage(tag?: string): CodeLanguage | undefined {
  const key = tag?.trim().split(/\s+/)[0]?.toLowerCase();
  if (!key) {
    return undefined;
  }
  return LANGUAGES[ALIASES[key] ?? key] ?? {name: tag!.trim()};
}
