type BottomBarProps = {
  message: string;
};

export function BottomBar({ message }: BottomBarProps) {
  return (
    <footer className="bottombar">
      <div className="bottombar__left">
        <span className="bottombar__indicator" />
        <span>{message}</span>
      </div>
      <div className="bottombar__right">
        <span>Mock data only</span>
        <span>Orca interop pending</span>
        <span>AI API calls disabled</span>
      </div>
    </footer>
  );
}
