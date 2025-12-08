export default function TerminalLine({ 
  content, 
  isCommand 
}: { 
  content: React.ReactNode; 
  isCommand?: boolean 
}) {
  return (
    <div className={`py-1 ${isCommand ? 'text-white font-medium' : 'text-gray-300'} animate-fadeIn`}>
      {content}
    </div>
  );
}