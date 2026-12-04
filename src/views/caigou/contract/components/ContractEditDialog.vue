<template>
  <!-- 方案 A：v-show 关窗瞬时隐藏；布局对齐到货验收「添加入库」 -->
  <div v-show="open" class="local-modal-mask" :class="{ 'is-nested-material-open': dialogMaterialShow }">
    <div class="local-modal-content apply-modal-root-content" :class="{ 'is-nested-open': dialogMaterialShow }">
      <div class="modal-header">
        <div class="modal-title">{{ title }}</div>
        <el-button size="small" class="close-btn" @click="cancel">关闭</el-button>
      </div>

      <el-form ref="form" :model="form" :rules="formRules" label-width="70px" size="small" class="modal-form-compact" hide-required-asterisk>
        <div class="form-fields-container list-query-panel apply-modal-query-panel">
          <el-row :gutter="0" class="apply-modal-form-row apply-modal-row-first" type="flex">
            <el-col class="apply-modal-field apply-modal-field--compact">
              <el-form-item label="单号" prop="billNo" class="form-item-header-billno">
                <el-input v-model="form.billNo" disabled placeholder="保存后自动生成" :title="form.billNo || ''" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--compact">
              <el-form-item label="合同类型" prop="contractType" class="apply-modal-label-required">
                <el-select
                  v-model="form.contractType"
                  :disabled="formReadonly"
                  placeholder="合同类型"
                  class="header-field-select-compact"
                >
                  <el-option label="续签" value="renew" />
                  <el-option label="新签" value="new" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--compact">
              <el-form-item label="供应商" prop="supplierId" class="form-item-header-supplier apply-modal-label-required">
                <SelectSupplier
                  v-model="form.supplierId"
                  :onlyEnabled="true"
                  :value2="formReadonly || detailList.length > 0"
                  placeholder="供应商"
                  class="header-field-select-compact"
                  @input="onContractSupplierChange"
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--date">
              <el-form-item label="申请日期" prop="billDate" class="apply-modal-label-required">
                <el-date-picker
                  v-model="form.billDate"
                  type="date"
                  value-format="yyyy-MM-dd"
                  :disabled="formReadonly"
                  placeholder="申请日期"
                  style="width: 100%"
                  clearable
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="申请人">
                <el-input :value="form.createByName || '--'" disabled />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="0" class="apply-modal-form-row apply-modal-row-second" type="flex">
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="合同名称" prop="contractName">
                <el-input v-model="form.contractName" :disabled="formReadonly" maxlength="200" clearable placeholder="合同名称" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="合同编号" prop="contractNo" class="apply-modal-label-required">
                <el-input v-model="form.contractNo" :disabled="formReadonly" maxlength="64" clearable placeholder="合同编号" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="合同金额" prop="contractAmt" class="apply-modal-label-required">
                <el-input-number
                  v-model="form.contractAmt"
                  :disabled="formReadonly"
                  :precision="2"
                  :min="0"
                  :controls="false"
                  class="contract-amt-input"
                  placeholder="合同金额"
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--date">
              <el-form-item label="开始日期" prop="contractStartDate" class="apply-modal-label-required">
                <el-date-picker
                  v-model="form.contractStartDate"
                  type="date"
                  value-format="yyyy-MM-dd"
                  :disabled="formReadonly"
                  placeholder="开始日期"
                  style="width: 100%"
                  clearable
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--date">
              <el-form-item label="结束日期" prop="contractEndDate" class="apply-modal-label-required">
                <el-date-picker
                  v-model="form.contractEndDate"
                  type="date"
                  value-format="yyyy-MM-dd"
                  :disabled="formReadonly"
                  placeholder="结束日期"
                  style="width: 100%"
                  clearable
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="中标号" prop="bidNo">
                <el-input v-model="form.bidNo" :disabled="formReadonly" maxlength="64" clearable placeholder="中标号" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="0" class="apply-modal-form-row apply-modal-row-third" type="flex">
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="联系人" prop="contactName">
                <el-input v-model="form.contactName" :disabled="formReadonly" maxlength="64" clearable placeholder="联系人" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="联系电话" prop="contactPhone">
                <el-input v-model="form.contactPhone" :disabled="formReadonly" maxlength="32" clearable placeholder="联系电话" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--remark">
              <el-form-item label="公司地址" prop="companyAddress">
                <el-input v-model="form.companyAddress" :disabled="formReadonly" maxlength="200" clearable placeholder="公司地址" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--remark">
              <el-form-item label="社会统一代码" prop="socialCreditCode" label-width="98px">
                <el-input v-model="form.socialCreditCode" :disabled="formReadonly" maxlength="64" clearable placeholder="社会统一代码" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--remark">
              <el-form-item label="备注" prop="remark">
                <el-input v-model="form.remark" :disabled="formReadonly" placeholder="备注" clearable maxlength="500" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <el-row :gutter="0" class="list-toolbar apply-modal-toolbar">
          <div class="list-toolbar-left">
            <span class="apply-modal-detail-title">合同明细信息</span>
            <template v-if="!formReadonly">
              <el-button type="primary" size="small" class="spd-btn spd-btn--primary" icon="el-icon-plus" @click="handleAddDetail">添加</el-button>
              <el-button type="danger" size="small" class="spd-btn spd-btn--danger" icon="el-icon-delete" @click="handleDeleteDetail">删除</el-button>
              <el-button
                type="primary"
                size="small"
                class="spd-btn spd-btn--primary"
                icon="el-icon-check"
                :loading="saving"
                @click="submitForm"
              >保 存</el-button>
            </template>
          </div>
        </el-row>

        <div class="modal-detail-section apply-modal-table-panel">
          <div class="table-wrapper">
            <el-table
              :data="detailList"
              class="apply-detail-table"
              border
              :height="detailTableHeight"
              @selection-change="handleDetailSelectionChange"
            >
              <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" />
              <el-table-column label="序号" align="center" prop="index" width="60" show-overflow-tooltip resizable />
              <el-table-column label="产品编码" align="center" prop="materialCode" min-width="120" show-overflow-tooltip resizable sortable>
                <template slot-scope="scope"><span>{{ scope.row.materialCode || '--' }}</span></template>
              </el-table-column>
              <el-table-column
                label="产品名称"
                align="left"
                header-align="center"
                prop="materialName"
                min-width="160"
                :show-overflow-tooltip="false"
                class-name="detail-col-text-wrap"
                resizable
                sortable
              >
                <template slot-scope="scope">
                  <span class="detail-text-cell-2line" :title="scope.row.materialName || '--'">{{ scope.row.materialName || '--' }}</span>
                </template>
              </el-table-column>
              <el-table-column label="规格" align="center" prop="speci" min-width="110" show-overflow-tooltip resizable>
                <template slot-scope="scope"><span>{{ scope.row.speci || '--' }}</span></template>
              </el-table-column>
              <el-table-column label="型号" align="center" prop="model" min-width="100" show-overflow-tooltip resizable>
                <template slot-scope="scope"><span>{{ scope.row.model || '--' }}</span></template>
              </el-table-column>
              <el-table-column label="单位" align="center" prop="unit" width="70" show-overflow-tooltip resizable>
                <template slot-scope="scope"><span>{{ scope.row.unit || '--' }}</span></template>
              </el-table-column>
              <el-table-column label="单价" align="center" prop="unitPrice" min-width="110" resizable>
                <template slot-scope="scope">
                  <el-input
                    v-if="!formReadonly"
                    v-model="scope.row.unitPrice"
                    size="small"
                    class="detail-input-compact"
                    placeholder="单价"
                    clearable
                    @input="onUnitPriceInput(scope.row)"
                  />
                  <span v-else>{{ formatAmt(scope.row.unitPrice) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="生产厂家" align="center" prop="manufacturer" min-width="140" show-overflow-tooltip resizable>
                <template slot-scope="scope"><span>{{ scope.row.manufacturer || '--' }}</span></template>
              </el-table-column>
              <el-table-column label="注册证号" align="center" prop="regNo" min-width="140" show-overflow-tooltip resizable>
                <template slot-scope="scope"><span>{{ scope.row.regNo || '--' }}</span></template>
              </el-table-column>
              <el-table-column label="注册证号有效期" align="center" prop="regValidDate" min-width="130" show-overflow-tooltip resizable>
                <template slot-scope="scope"><span>{{ scope.row.regValidDate || '--' }}</span></template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-form>

      <SelectMaterialFilter
        v-if="dialogMaterialShow"
        :nested="true"
        :DialogComponentShow="dialogMaterialShow"
        :supplierValue="form.supplierId"
        :excludeMaterialIds="excludeMaterialIds"
        :hideStockDetailColumns="true"
        column-preset="priceAdjust"
        modal-title="HT-添加明细"
        @closeDialog="closeMaterialDialog"
        @selectData="selectMaterialData"
      />
    </div>
  </div>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import SelectMaterialFilter from '@/components/SelectModel/SelectMaterialFilter'
import SelectSupplier from '@/components/SelectModel/SelectSupplier'
import { getSupplier } from '@/api/foundation/supplier'

export default {
  name: 'ContractEditDialog',
  mixins: [
    createHostProxyMixin(vm =>
      vm.$options && (vm.$options.name === 'PurchaseContract' || vm.$options.name === 'PurchaseContractAudit')
    )
  ],
  components: { SelectMaterialFilter, SelectSupplier },
  inheritAttrs: false,
  data() {
    return {
      formRules: {
        contractType: [{ required: true, message: '请选择合同类型', trigger: 'change' }],
        supplierId: [{ required: true, message: '请选择供应商', trigger: 'change' }],
        contractNo: [{ required: true, message: '请填写合同编号', trigger: 'blur' }],
        contractAmt: [{ required: true, message: '请填写合同金额', trigger: 'blur' }],
        billDate: [{ required: true, message: '请选择申请日期', trigger: 'change' }],
        contractStartDate: [{ required: true, message: '请选择合同开始日期', trigger: 'change' }],
        contractEndDate: [{ required: true, message: '请选择合同结束日期', trigger: 'change' }]
      }
    }
  },
  methods: {
    /** 选中供应商后回填档案联系人/电话/地址/社会统一代码；档案为空则留空可手填 */
    onContractSupplierChange(supplierId) {
      if (this.formReadonly) return
      if (!supplierId) {
        this.form.contactName = ''
        this.form.contactPhone = ''
        this.form.companyAddress = ''
        this.form.socialCreditCode = ''
        return
      }
      getSupplier(supplierId)
        .then((res) => {
          const s = res && res.data ? res.data : null
          if (!s) return
          this.form.contactName = s.contacts || ''
          this.form.contactPhone = s.contactsPhone || ''
          this.form.companyAddress = s.address || ''
          this.form.socialCreditCode = s.taxNumber || ''
        })
        .catch(() => {})
    }
  }
}
</script>

<style scoped>
.detail-text-cell-2line {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-all;
  line-height: 1.35;
  white-space: normal;
}
.contract-amt-input {
  width: 140px;
}
.contract-amt-input >>> .el-input__inner {
  text-align: left;
}
</style>
