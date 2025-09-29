// JSON 파일 import를 위한 타입 선언
declare module '*.json' {
  const value: any;
  export default value;
}
