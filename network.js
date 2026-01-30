class NeuralNetwork {
    constructor(inputCount, hiddenCount, outputCount) {
        this.inputCount = inputCount;
        this.hiddenCount = hiddenCount;
        this.outputCount = outputCount;

        this.weightsIH = new Float32Array(this.inputCount * this.hiddenCount);
        this.biasH = new Float32Array(this.hiddenCount);
        this.weightsHO = new Float32Array(this.hiddenCount * this.outputCount);
        this.biasO = new Float32Array(this.outputCount);

        this.randomize();
    }

    randomize() {
        for (let i = 0; i < this.weightsIH.length; i++) this.weightsIH[i] = Math.random() * 2 - 1;
        for (let i = 0; i < this.biasH.length; i++) this.biasH[i] = Math.random() * 2 - 1;
        for (let i = 0; i < this.weightsHO.length; i++) this.weightsHO[i] = Math.random() * 2 - 1;
        for (let i = 0; i < this.biasO.length; i++) this.biasO[i] = Math.random() * 2 - 1;
    }

    // Mutation function for genetic algorithm
    mutate(rate) {
        const mutateVal = (val) => {
            if (Math.random() < rate) {
                return val + (Math.random() * 2 - 1) * 0.1; // Small adjustment
                // return Math.random() * 2 - 1; // Or total replacement
            }
            return val;
        };

        for (let i = 0; i < this.weightsIH.length; i++) this.weightsIH[i] = mutateVal(this.weightsIH[i]);
        for (let i = 0; i < this.biasH.length; i++) this.biasH[i] = mutateVal(this.biasH[i]);
        for (let i = 0; i < this.weightsHO.length; i++) this.weightsHO[i] = mutateVal(this.weightsHO[i]);
        for (let i = 0; i < this.biasO.length; i++) this.biasO[i] = mutateVal(this.biasO[i]);
    }

    predict(inputs) {
        // Hidden Layer
        let hidden = new Float32Array(this.hiddenCount);
        for (let j = 0; j < this.hiddenCount; j++) {
            let sum = 0;
            for (let i = 0; i < this.inputCount; i++) {
                sum += inputs[i] * this.weightsIH[i * this.hiddenCount + j]; // Correct indexing?
                // Weights matrix is Input x Hidden. 
                // Flat array: [i0h0, i0h1... i0hN, i1h0...]
                // Let's stick to standard: weights[i][j]
                // index = i * hiddenCount + j
            }
            sum += this.biasH[j];
            hidden[j] = this.sigmoid(sum);
        }

        // Output Layer
        let outputs = new Float32Array(this.outputCount);
        for (let k = 0; k < this.outputCount; k++) {
            let sum = 0;
            for (let j = 0; j < this.hiddenCount; j++) {
                sum += hidden[j] * this.weightsHO[j * this.outputCount + k];
            }
            sum += this.biasO[k];
            outputs[k] = this.sigmoid(sum);
        }

        return outputs;
    }

    sigmoid(x) {
        return 1 / (1 + Math.exp(-x));
    }
    
    copy() {
        const nn = new NeuralNetwork(this.inputCount, this.hiddenCount, this.outputCount);
        nn.weightsIH.set(this.weightsIH);
        nn.biasH.set(this.biasH);
        nn.weightsHO.set(this.weightsHO);
        nn.biasO.set(this.biasO);
        return nn;
    }
}
