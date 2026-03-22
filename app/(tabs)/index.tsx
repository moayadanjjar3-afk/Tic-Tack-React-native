import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { io } from "socket.io-client";

const { width } = Dimensions.get("window");
const BOARD_SIZE = width * 0.85;

const SERVER_URL = "http://192.168.1.101:3001";

export default function HomeScreen() {

const socketRef = useRef(null);

const [board,setBoard] = useState(Array(9).fill(null));
const [roomId,setRoomId] = useState("");
const [playerSymbol,setPlayerSymbol] = useState(null);
const [isXNext,setIsXNext] = useState(true);
const [isWaiting,setIsWaiting] = useState(false);

const [messages,setMessages] = useState([]);
const [messageInput,setMessageInput] = useState("");

const [showJoin,setShowJoin] = useState(false);
const [joinInput,setJoinInput] = useState("");

const [scores,setScores] = useState({X:0,O:0});
const [winnerCombo,setWinnerCombo] = useState([]);

const [connected,setConnected] = useState(false);

useEffect(()=>{

socketRef.current = io(SERVER_URL,{
transports:["websocket"]
});

const socket = socketRef.current;

socket.on("connect",()=>{
setConnected(true);
});

socket.on("game-created",(data)=>{
setRoomId(data.roomId);
setPlayerSymbol("X");
setIsWaiting(true);
});

socket.on("game-start",(data)=>{
setBoard(data.board);
setIsXNext(data.currentPlayer==="X");
setPlayerSymbol(data.playerSymbol);
setIsWaiting(false);
});

socket.on("move-made",(data)=>{
setBoard(data.board);
setIsXNext(data.currentPlayer==="X");
});

socket.on("game-over",(data)=>{
setBoard(data.board);
setScores(data.scores || scores);
setWinnerCombo(data.combo || []);
Alert.alert("Game Over",data.message);
});

socket.on("receive-message",(msg)=>{
setMessages(prev=>[...prev,msg]);
});

socket.on("player-disconnected",()=>{
Alert.alert("Opponent Left");
resetGame();
});

socket.on("error",(err)=>{
Alert.alert("Error",err.message);
});

return ()=>{
socket.disconnect();
};

},[]);

const resetGame=()=>{
setBoard(Array(9).fill(null));
setWinnerCombo([]);
setRoomId("");
setPlayerSymbol(null);
};

const handlePress=(index)=>{

if(board[index]) return;
if(isWaiting) return;

const myTurn = playerSymbol === (isXNext ? "X":"O");
if(!myTurn) return;

socketRef.current.emit("make-move",{
roomId,
index,
symbol:playerSymbol
});

};

const createGame=()=>{
socketRef.current.emit("create-game",{playerName:"Player"});
};

const joinGame=()=>{
if(!joinInput) return;

socketRef.current.emit("join-game",{
roomId:joinInput,
playerName:"Guest"
});

setRoomId(joinInput.toUpperCase());
setShowJoin(false);
};

const sendMessage=()=>{
if(!messageInput) return;

const msg={
roomId,
text:messageInput,
sender:playerSymbol
};

socketRef.current.emit("send-message",msg);
setMessageInput("");
};

const renderCell=(cell,index)=>{

const highlight = winnerCombo.includes(index);

return(
<TouchableOpacity
key={index}
style={[styles.cell, highlight && styles.winCell]}
onPress={()=>handlePress(index)}
>

{cell && (
<MaterialCommunityIcons
name={cell==="X"?"close":"circle-outline"}
size={60}
color={cell==="X"?"#ff4b2b":"#00d2ff"}
/>
)}

</TouchableOpacity>
);

};

return(

<LinearGradient
colors={["#141E30","#243B55"]}
style={styles.container}
>

<SafeAreaView style={styles.content}>

<Text style={styles.title}>ONLINE TIC TAC TOE</Text>

<View style={styles.connection}>
<Text style={{color:connected?"lime":"red"}}>
{connected ? "● Connected" : "● Offline"}
</Text>
</View>

<View style={styles.menu}>

<TouchableOpacity
style={styles.menuBtn}
onPress={createGame}
>
<Text style={styles.menuText}>Create Game</Text>
</TouchableOpacity>

<TouchableOpacity
style={styles.menuBtn}
onPress={()=>setShowJoin(true)}
>
<Text style={styles.menuText}>Join Game</Text>
</TouchableOpacity>

</View>

{roomId ? (
<Text style={styles.room}>Room: {roomId}</Text>
):null}

<View style={styles.scoreRow}>
<Text style={styles.score}>X : {scores.X}</Text>
<Text style={styles.score}>O : {scores.O}</Text>
</View>

<View style={styles.board}>
{board.map(renderCell)}
</View>

<Text style={styles.turn}>
{isWaiting ? "Waiting for opponent..." :
`Turn: ${isXNext ? "X":"O"}`}
</Text>

<View style={styles.chatBox}>

<FlatList
data={messages}
keyExtractor={(_,i)=>i.toString()}
renderItem={({item})=>(
<Text style={styles.chatMsg}>
{item.sender}: {item.text}
</Text>
)}
/>

<View style={styles.chatInputRow}>

<TextInput
style={styles.chatInput}
placeholder="Message..."
value={messageInput}
onChangeText={setMessageInput}
/>

<TouchableOpacity
style={styles.sendBtn}
onPress={sendMessage}
>
<Text style={{color:"#fff"}}>Send</Text>
</TouchableOpacity>

</View>

</View>

<Modal visible={showJoin} transparent animationType="fade">

<View style={styles.modalBg}>

<View style={styles.modal}>

<TextInput
style={styles.input}
placeholder="Enter Room ID"
autoCapitalize="characters"
onChangeText={setJoinInput}
/>

<TouchableOpacity
style={styles.joinBtn}
onPress={joinGame}
>
<Text style={{color:"#fff"}}>Join</Text>
</TouchableOpacity>

<TouchableOpacity
onPress={()=>setShowJoin(false)}
>
<Text style={{color:"red",marginTop:10}}>
Cancel
</Text>
</TouchableOpacity>

</View>

</View>

</Modal>

</SafeAreaView>

</LinearGradient>

);
}

const styles = StyleSheet.create({

container:{
flex:1
},

content:{
flex:1,
alignItems:"center",
padding:20
},

title:{
fontSize:28,
fontWeight:"bold",
color:"#fff",
marginBottom:10
},

connection:{
marginBottom:10
},

menu:{
flexDirection:"row",
gap:10,
marginBottom:20
},

menuBtn:{
backgroundColor:"#ffffff22",
padding:15,
borderRadius:10
},

menuText:{
color:"#fff",
fontWeight:"bold"
},

room:{
color:"#FFD700",
fontSize:18,
marginBottom:10
},

scoreRow:{
flexDirection:"row",
gap:40,
marginBottom:10
},

score:{
color:"#fff",
fontSize:18
},

board:{
width:BOARD_SIZE,
height:BOARD_SIZE,
flexDirection:"row",
flexWrap:"wrap",
backgroundColor:"#ffffff10",
borderRadius:15,
overflow:"hidden"
},

cell:{
width:BOARD_SIZE/3,
height:BOARD_SIZE/3,
borderWidth:1,
borderColor:"#ffffff22",
alignItems:"center",
justifyContent:"center"
},

winCell:{
backgroundColor:"#00ff8855"
},

turn:{
color:"#fff",
fontSize:22,
marginTop:20
},

chatBox:{
width:"100%",
marginTop:20,
backgroundColor:"#00000040",
padding:10,
borderRadius:10,
height:150
},

chatMsg:{
color:"#fff",
marginBottom:5
},

chatInputRow:{
flexDirection:"row",
marginTop:5
},

chatInput:{
flex:1,
backgroundColor:"#fff",
padding:8,
borderRadius:5
},

sendBtn:{
backgroundColor:"#ff4b2b",
padding:10,
marginLeft:5,
borderRadius:5
},

modalBg:{
flex:1,
backgroundColor:"#000000aa",
justifyContent:"center",
alignItems:"center"
},

modal:{
backgroundColor:"#fff",
padding:20,
borderRadius:15,
width:"80%",
alignItems:"center"
},

input:{
width:"100%",
borderBottomWidth:1,
padding:10,
marginBottom:20
},

joinBtn:{
backgroundColor:"#243B55",
padding:15,
borderRadius:10,
width:"100%",
alignItems:"center"
}

});