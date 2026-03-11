export default function Home() {

  return (
    <div className="w-[100vw] h-[100vh]">
        <div className="flex flex-row justify-around items-center w-[100%] h-[100%]">
            <a className="flex justify-center items-center bg-white w-[40%] h-[70%]" href="/murm">
                <div className="w-[90%] h-[90%] bg-black flex items-center justify-center">
                    <span className="text-xl text-blue-400">murm</span>
                </div>
            </a>
            <a className="flex justify-center items-center bg-black w-[40%] h-[70%]" href="/waves">
                <div className="w-[90%] h-[90%] bg-white flex items-center justify-center">
                    <span className="text-xl text-blue-400">waves</span>
                </div>
            </a>
        </div>
    </div>
  );
}
